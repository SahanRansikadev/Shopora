import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, requireUuid, success } from '@/lib/api/http';
import { storeModerationSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { moderateStore } from '@/lib/services/stores';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const admin = await requireUser(request, [UserRole.ADMIN]);
    const { id } = await params;
    const input = await parseBody(request, storeModerationSchema);
    return success({ store: await moderateStore(admin.id, requireUuid(id, 'Store'), input) });
  });
}
