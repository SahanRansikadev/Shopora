import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { cartItemCreateSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { addCartItem } from '@/lib/services/cart';

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.CUSTOMER]);
    const input = await parseBody(request, cartItemCreateSchema);
    return success({ cart: await addCartItem(user.id, input.productId, input.quantity) }, 201);
  });
}
