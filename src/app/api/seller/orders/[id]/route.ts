import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, requireUuid, success } from '@/lib/api/http';
import { orderStatusSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { updateOrderStatus } from '@/lib/services/orders';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.SELLER]);
    const { id } = await params;
    const orderId = requireUuid(id, 'Order');
    const input = await parseBody(request, orderStatusSchema);
    return success({ order: await updateOrderStatus(orderId, input, user.id) });
  });
}
