import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { categoryCreateSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { createCategory, listAllCategories } from '@/lib/services/categories';

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    return success({ categories: await listAllCategories() });
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    const input = await parseBody(request, categoryCreateSchema);
    return success({ category: await createCategory(input) }, 201);
  });
}
