import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, requireUuid, success } from '@/lib/api/http';
import { productUpdateSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { getAdminProduct, updateAdminProduct } from '@/lib/services/admin';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const { id } = await params;
    return success({ product: await getAdminProduct(requireUuid(id, 'Product')) });
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const { id: rawId } = await params;
    const id = requireUuid(rawId, 'Product');
    const input = await parseBody(request, productUpdateSchema);
    return success({ product: await updateAdminProduct(id, input) });
  });
}
