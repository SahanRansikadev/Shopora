import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, requireUuid, success } from '@/lib/api/http';
import { customerOrderCancellationSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { getCustomerOrder, updateOrderStatus } from '@/lib/services/orders';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.CUSTOMER]);
    const { id } = await params;
    return success({ order: await getCustomerOrder(user.id, requireUuid(id, 'Order')) });
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.CUSTOMER]);
    const { id } = await params;
    const orderId = requireUuid(id, 'Order');
    const input = await parseBody(request, customerOrderCancellationSchema);
    return success({ order: await updateOrderStatus(orderId, input, undefined, user.id) });
  });
}
