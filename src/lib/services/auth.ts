import { UserRole } from '@/generated/prisma/client';
import type { z } from 'zod';
import { registerSchema } from '@/lib/api/schemas';
import { ApiError } from '@/lib/api/http';
import { getPrisma } from '@/lib/prisma';
import { getSupabase } from '@/lib/supabase';

type Registration = z.output<typeof registerSchema>;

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

  if (input.role === 'SELLER') {
    const slugExists = await db.sellerStore.findUnique({ where: { slug: input.storeSlug } });
    if (slugExists) {
      throw new ApiError(409, 'STORE_SLUG_TAKEN', 'That store URL is already in use.');
    }
  }

  const { data, error } = await getSupabase().auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: { full_name: input.fullName } },
  });

  if (error) {
    throw new ApiError(400, 'REGISTRATION_FAILED', error.message);
  }
  if (!data.user) {
    throw new ApiError(502, 'AUTH_PROVIDER_ERROR', 'The authentication provider did not return a user.');
  }
  const authUser = data.user;
  if (authUser.identities?.length === 0) {
    return {
      status: 202,
      body: { message: 'If registration can proceed, confirmation instructions will be sent to the supplied email.' },
    };
  }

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
      await transaction.sellerStore.create({
        data: {
          ownerId: createdProfile.id,
          name: input.storeName,
          slug: input.storeSlug,
          description: input.storeDescription,
        },
      });
    }

    return createdProfile;
  });

  return {
    status: 201,
    body: {
      profile,
      session: sessionPayload(data.session),
      requiresEmailConfirmation: data.session === null,
    },
  };
}

export async function login(email: string, password: string) {
  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password });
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
