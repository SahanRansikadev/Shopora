import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { paginationSchema } from '@/lib/api/schemas';
import { parseQuery } from '@/lib/api/validation';
import { createOrdersFromCart, listCustomerOrders } from '@/lib/services/orders';

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.CUSTOMER]);
    const page = parseQuery(request.url, paginationSchema);
    return success(await listCustomerOrders(user.id, page));
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.CUSTOMER]);
    return success({ orders: await createOrdersFromCart(user.id) }, 201);
  });
}
