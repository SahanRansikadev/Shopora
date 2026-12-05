import type { NextRequest } from 'next/server';
import { ProductStatus, UserRole } from '@/generated/prisma/client';
import { z } from 'zod';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { paginationSchema } from '@/lib/api/schemas';
import { parseQuery } from '@/lib/api/validation';
import { listAdminProducts } from '@/lib/services/admin';

const querySchema = paginationSchema.extend({
  status: z.nativeEnum(ProductStatus).optional(),
});

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const query = parseQuery(request.url, querySchema);
    return success(await listAdminProducts(query.page, query.limit, query.status));
  });
}
