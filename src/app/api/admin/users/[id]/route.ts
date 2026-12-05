import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, requireUuid, success } from '@/lib/api/http';
import { accountStatusSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { setUserActive } from '@/lib/services/admin';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const admin = await requireUser(request, [UserRole.ADMIN]);
    const { id } = await params;
    const input = await parseBody(request, accountStatusSchema);
    return success({ user: await setUserActive(admin.id, requireUuid(id, 'User'), input.isActive) });
  });
}
