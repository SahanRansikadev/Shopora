import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { getCart } from '@/lib/services/cart';

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.CUSTOMER]);
    return success({ cart: await getCart(user.id) });
  });
}
