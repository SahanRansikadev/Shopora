import type { NextRequest } from 'next/server';
import { OrderStatus, UserRole } from '@/generated/prisma/client';
import { z } from 'zod';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { paginationSchema } from '@/lib/api/schemas';
import { parseQuery } from '@/lib/api/validation';
import { listAdminOrders } from '@/lib/services/orders';

const querySchema = paginationSchema.extend({ status: z.nativeEnum(OrderStatus).optional() });

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const query = parseQuery(request.url, querySchema);
    return success(await listAdminOrders(query, query.status));
  });
}
