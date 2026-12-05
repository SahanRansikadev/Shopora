import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { paginationSchema } from '@/lib/api/schemas';
import { parseQuery } from '@/lib/api/validation';
import { listSellerOrders } from '@/lib/services/orders';

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.SELLER]);
    const page = parseQuery(request.url, paginationSchema);
    return success(await listSellerOrders(user.id, page));
  });
}
