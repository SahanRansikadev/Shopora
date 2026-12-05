import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { paginationSchema } from '@/lib/api/schemas';
import { parseQuery } from '@/lib/api/validation';
import { listAdminUsers } from '@/lib/services/admin';
import { z } from 'zod';

const querySchema = paginationSchema.extend({ role: z.nativeEnum(UserRole).optional() });

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const query = parseQuery(request.url, querySchema);
    return success(await listAdminUsers(query.page, query.limit, query.role));
  });
}
