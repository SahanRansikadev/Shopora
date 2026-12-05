import { UserRole } from '@/generated/prisma/client';
import type { z } from 'zod';
import { registerSchema } from '@/lib/api/schemas';
import { ApiError } from '@/lib/api/http';
import { getPrisma } from '@/lib/prisma';
import { getSupabase, getSupabaseAdmin } from '@/lib/supabase';

type Registration = z.output<typeof registerSchema>;

function createStoreSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140) || 'shop';
}

async function createUniqueStoreSlug(
  db: { sellerStore: { findUnique: (args: { where: { slug: string } }) => Promise<{ id: string } | null> } },
  name: string,
) {
  const baseSlug = createStoreSlug(name);
  let slug = baseSlug;
  let suffix = 2;
  while (await db.sellerStore.findUnique({ where: { slug } })) {
    const suffixText = `-${suffix}`;
    slug = `${baseSlug.slice(0, 140 - suffixText.length)}${suffixText}`;
    suffix += 1;
  }
  return slug;
}

function isRateLimitError(error: { status?: number; code?: string; message: string }) {
  return error.status === 429
    || error.code?.toLowerCase().includes('rate_limit') === true
    || /rate.?limit/i.test(error.message);
}

function sessionPayload(session: {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
} | null) {
  if (!session) return null;
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at ?? null,
  };
}

export async function register(input: Registration) {
  const db = getPrisma();

  const { data, error } = await getSupabaseAdmin().auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.fullName },
  });

  if (error) {
    if (error.code?.toLowerCase() === 'email_exists'
      || error.message.toLowerCase().includes('already registered')
      || error.message.toLowerCase().includes('already been registered')) {
      throw new ApiError(409, 'EMAIL_TAKEN', 'An account with that email already exists.');
    }
    throw new ApiError(400, 'REGISTRATION_FAILED', 'Registration could not be completed. Check your details and try again.');
  }
  if (!data.user) {
    throw new ApiError(502, 'AUTH_PROVIDER_ERROR', 'The authentication provider did not return a user.');
  }
  const authUser = data.user;

  const profile = await db.$transaction(async (transaction) => {
    const createdProfile = await transaction.userProfile.upsert({
      where: { id: authUser.id },
      create: {
        id: authUser.id,
        email: input.email,
        fullName: input.fullName,
        role: input.role === 'SELLER' ? UserRole.SELLER : UserRole.CUSTOMER,
      },
      update: {
        email: input.email,
        fullName: input.fullName,
        role: input.role === 'SELLER' ? UserRole.SELLER : UserRole.CUSTOMER,
        isActive: true,
      },
    });

    if (input.role === 'SELLER') {
      const storeSlug = await createUniqueStoreSlug(transaction, input.storeName);
      await transaction.sellerStore.create({
        data: {
          ownerId: createdProfile.id,
          name: input.storeName,
          slug: storeSlug,
          description: input.storeDescription,
          imageUrl: input.storeImageUrl,
        },
      });
    }

    return createdProfile;
  });

  const signIn = await getSupabase().auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (signIn.error || !signIn.data.session) {
    throw new ApiError(502, 'AUTH_PROVIDER_ERROR', 'The account was created, but a sign-in session could not be started.');
  }

  return {
    status: 201,
    body: {
      profile,
      session: sessionPayload(signIn.data.session),
    },
  };
}

export async function login(email: string, password: string) {
  const supabase = getSupabase();
  let { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error?.code?.toLowerCase() === 'email_not_confirmed') {
    const admin = getSupabaseAdmin();
    let page = 1;
    let authUserId: string | undefined;

    while (!authUserId) {
      const users = await admin.auth.admin.listUsers({ page, perPage: 100 });
      if (users.error) break;

      authUserId = users.data.users.find(
        (user) => user.email?.toLowerCase() === email.toLowerCase(),
      )?.id;
      if (users.data.users.length < 100) break;
      page += 1;
    }

    if (authUserId) {
      await admin.auth.admin.updateUserById(authUserId, { email_confirm: true });
      ({ data, error } = await supabase.auth.signInWithPassword({ email, password }));
    }
  }
  if (error && isRateLimitError(error)) {
    throw new ApiError(429, 'AUTH_RATE_LIMITED', 'Too many sign-in attempts. Wait a while before trying again.');
  }
  if (error || !data.user || !data.session) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }

  const profile = await getPrisma().userProfile.findUnique({
    where: { id: data.user.id },
  });
  if (!profile || !profile.isActive) {
    throw new ApiError(403, 'ACCOUNT_DISABLED', 'This account is unavailable.');
  }

  return { profile, session: sessionPayload(data.session) };
}

export async function refreshSession(refreshToken: string) {
  const { data, error } = await getSupabase().auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'The refresh token is invalid or expired.');
  }

  return sessionPayload(data.session);
}
