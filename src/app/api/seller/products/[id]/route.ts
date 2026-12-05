import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, requireUuid, success } from '@/lib/api/http';
import { productUpdateSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { archiveSellerProduct, updateSellerProduct } from '@/lib/services/catalog';

async function productId(params: Promise<{ id: string }>) {
  const { id } = await params;
  return requireUuid(id, 'Product');
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.SELLER]);
    const id = await productId(params);
    const input = await parseBody(request, productUpdateSchema);
    return success({ product: await updateSellerProduct(user.id, id, input) });
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.SELLER]);
    return success(await archiveSellerProduct(user.id, await productId(params)));
  });
}
