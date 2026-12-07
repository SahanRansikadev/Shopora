import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, requireUuid, success } from '@/lib/api/http';
import { adminStoreManagementSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import {
  approveAdminStoreTypes,
  moderateStore,
  removeAdminStore,
  updateAdminStore,
} from '@/lib/services/stores';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const admin = await requireUser(request, [UserRole.ADMIN]);
    const { id } = await params;
    const storeId = requireUuid(id, 'Store');
    const input = await parseBody(request, adminStoreManagementSchema);
    if ('status' in input) {
      return success({ store: await moderateStore(admin.id, storeId, input) });
    }
    if ('approveTypes' in input) {
      return success({ store: await approveAdminStoreTypes(admin.id, storeId, input) });
    }
    return success({ store: await updateAdminStore(storeId, input) });
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const { id } = await params;
    return success(await removeAdminStore(requireUuid(id, 'Store')));
  });
}
