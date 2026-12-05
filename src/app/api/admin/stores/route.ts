import type { NextRequest } from 'next/server';
import { StoreStatus, UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { paginationSchema } from '@/lib/api/schemas';
import { parseQuery } from '@/lib/api/validation';
import { listAdminStores } from '@/lib/services/stores';
import { z } from 'zod';

const querySchema = paginationSchema.extend({ status: z.nativeEnum(StoreStatus).optional() });

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const query = parseQuery(request.url, querySchema);
    return success(await listAdminStores(query.page, query.limit, query.status));
  });
}
