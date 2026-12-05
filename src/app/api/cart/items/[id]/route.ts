import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, requireUuid, success } from '@/lib/api/http';
import { cartItemUpdateSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { removeCartItem, updateCartItem } from '@/lib/services/cart';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.CUSTOMER]);
    const { id } = await params;
    const itemId = requireUuid(id, 'Cart item');
    const input = await parseBody(request, cartItemUpdateSchema);
    return success({ cart: await updateCartItem(user.id, itemId, input.quantity) });
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.CUSTOMER]);
    const { id } = await params;
    return success({ cart: await removeCartItem(user.id, requireUuid(id, 'Cart item')) });
  });
}
