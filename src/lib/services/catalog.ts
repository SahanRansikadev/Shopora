import { ProductStatus, StoreStatus, type Prisma } from '@/generated/prisma/client';
import type { z } from 'zod';
import { ApiError } from '@/lib/api/http';
import { getPrisma } from '@/lib/prisma';
import type { productCreateSchema, productUpdateSchema } from '@/lib/api/schemas';

type ProductCreate = z.output<typeof productCreateSchema>;
type ProductUpdate = z.output<typeof productUpdateSchema>;

export async function listCategories() {
  return getPrisma().category.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true, description: true },
  });
}

export async function listProducts(query: {
  page: number;
  limit: number;
  q?: string;
  categoryId?: string;
}) {
  const where: Prisma.ProductWhereInput = {
    status: ProductStatus.ACTIVE,
    store: { status: StoreStatus.APPROVED, owner: { isActive: true } },
    category: { isActive: true },
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.q ? {
      OR: [
        { name: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
      ],
    } : {}),
  };
  const db = getPrisma();
  const [items, total] = await db.$transaction([
    db.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        store: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    db.product.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}

export async function getProduct(id: string) {
  const product = await getPrisma().product.findFirst({
    where: {
      id,
      status: ProductStatus.ACTIVE,
      store: { status: StoreStatus.APPROVED, owner: { isActive: true } },
      category: { isActive: true },
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      store: { select: { id: true, name: true, slug: true } },
    },
  });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');
  return product;
}

async function getApprovedStore(ownerId: string) {
  const store = await getPrisma().sellerStore.findUnique({ where: { ownerId } });
  if (!store || store.status !== StoreStatus.APPROVED) {
    throw new ApiError(403, 'STORE_NOT_APPROVED', 'An approved seller store is required for product management.');
  }
  return store;
}

export async function listSellerProducts(ownerId: string, page: number, limit: number) {
  const store = await getApprovedStore(ownerId);
  const db = getPrisma();
  const [items, total] = await db.$transaction([
    db.product.findMany({
      where: { storeId: store.id },
      include: { category: { select: { id: true, name: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.product.count({ where: { storeId: store.id } }),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function createSellerProduct(ownerId: string, input: ProductCreate) {
  const store = await getApprovedStore(ownerId);
  const category = await getPrisma().category.findFirst({
    where: { id: input.categoryId, isActive: true },
  });
  if (!category) throw new ApiError(400, 'CATEGORY_UNAVAILABLE', 'The selected category is unavailable.');

  return getPrisma().product.create({
    data: {
      ...input,
      price: input.price.toFixed(2),
      storeId: store.id,
    },
  });
}

export async function updateSellerProduct(ownerId: string, id: string, input: ProductUpdate) {
  const store = await getApprovedStore(ownerId);
  const product = await getPrisma().product.findFirst({ where: { id, storeId: store.id } });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');

  if (input.categoryId) {
    const category = await getPrisma().category.findFirst({
      where: { id: input.categoryId, isActive: true },
    });
    if (!category) throw new ApiError(400, 'CATEGORY_UNAVAILABLE', 'The selected category is unavailable.');
  }

  return getPrisma().product.update({
    where: { id },
    data: {
      ...input,
      ...(input.price !== undefined ? { price: input.price.toFixed(2) } : {}),
    },
  });
}

export async function archiveSellerProduct(ownerId: string, id: string) {
  const store = await getApprovedStore(ownerId);
  const product = await getPrisma().product.updateMany({
    where: { id, storeId: store.id },
    data: { status: ProductStatus.ARCHIVED },
  });
  if (product.count === 0) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');
  return { id, status: ProductStatus.ARCHIVED };
}
