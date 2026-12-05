import { ApiError } from '@/lib/api/http';
import { getPrisma } from '@/lib/prisma';
import type { categoryCreateSchema, categoryUpdateSchema } from '@/lib/api/schemas';
import type { z } from 'zod';

type CategoryCreate = z.output<typeof categoryCreateSchema>;
type CategoryUpdate = z.output<typeof categoryUpdateSchema>;

export async function listAllCategories() {
  return getPrisma().category.findMany({ orderBy: { name: 'asc' } });
}

export async function createCategory(input: CategoryCreate) {
  return getPrisma().category.create({ data: input });
}

export async function updateCategory(id: string, input: CategoryUpdate) {
  const result = await getPrisma().category.updateMany({ where: { id }, data: input });
  if (result.count === 0) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category was not found.');
  return getPrisma().category.findUniqueOrThrow({ where: { id } });
}

export async function deactivateCategory(id: string) {
  const result = await getPrisma().category.updateMany({
    where: { id },
    data: { isActive: false },
  });
  if (result.count === 0) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category was not found.');
  return getPrisma().category.findUniqueOrThrow({ where: { id } });
}
