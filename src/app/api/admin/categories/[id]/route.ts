import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, requireUuid, success } from '@/lib/api/http';
import { categoryUpdateSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { deactivateCategory, updateCategory } from '@/lib/services/categories';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const { id: rawId } = await params;
    const id = requireUuid(rawId, 'Category');
    const input = await parseBody(request, categoryUpdateSchema);
    return success({ category: await updateCategory(id, input) });
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const { id: rawId } = await params;
    return success({ category: await deactivateCategory(requireUuid(rawId, 'Category')) });
  });
}
