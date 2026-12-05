import type { NextRequest } from 'next/server';
import type { UserRole } from '@/generated/prisma/client';
import { getPrisma } from '@/lib/prisma';
import { getSupabase } from '@/lib/supabase';
import { ApiError } from './http';

export async function requireUser(
  request: NextRequest,
  roles?: UserRole[],
) {
  const authorization = request.headers.get('authorization');
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'A valid Bearer access token is required.');
  }

  const { data, error } = await getSupabase().auth.getUser(match[1]);
  if (error || !data.user) {
    throw new ApiError(401, 'INVALID_TOKEN', 'The access token is invalid or expired.');
  }

  const profile = await getPrisma().userProfile.findUnique({
    where: { id: data.user.id },
  });
  if (!profile || !profile.isActive) {
    throw new ApiError(403, 'ACCOUNT_DISABLED', 'This account is unavailable.');
  }

  if (roles && !roles.includes(profile.role)) {
    throw new ApiError(403, 'FORBIDDEN', 'Your account does not have permission for this action.');
  }

  return profile;
}
