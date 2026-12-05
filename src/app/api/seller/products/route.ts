import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { paginationSchema, productCreateSchema } from '@/lib/api/schemas';
import { parseBody, parseQuery } from '@/lib/api/validation';
import { createSellerProduct, listSellerProducts } from '@/lib/services/catalog';

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.SELLER]);
    const query = parseQuery(request.url, paginationSchema);
    return success(await listSellerProducts(user.id, query.page, query.limit));
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.SELLER]);
    const input = await parseBody(request, productCreateSchema);
    return success({ product: await createSellerProduct(user.id, input) }, 201);
  });
}
