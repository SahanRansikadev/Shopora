import { OrderStatus, ProductStatus, StoreStatus, UserRole, type Prisma } from '@/generated/prisma/client';
import { ApiError } from '@/lib/api/http';
import { getPrisma } from '@/lib/prisma';
import type { productUpdateSchema } from '@/lib/api/schemas';
import type { z } from 'zod';

type ProductUpdate = z.output<typeof productUpdateSchema>;

export async function getAdminDashboard() {
  const db = getPrisma();
  const [customers, sellers, pendingStores, activeProducts, openOrders] = await db.$transaction([
    db.userProfile.count({ where: { role: UserRole.CUSTOMER, isActive: true } }),
    db.userProfile.count({ where: { role: UserRole.SELLER, isActive: true } }),
    db.sellerStore.count({ where: { status: StoreStatus.PENDING } }),
    db.product.count({ where: { status: ProductStatus.ACTIVE } }),
    db.order.count({ where: { status: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PROCESSING] } } }),
  ]);
  return { customers, sellers, pendingStores, activeProducts, openOrders };
}

export async function listAdminUsers(
  page: number,
  limit: number,
  role?: UserRole,
) {
  const where = role ? { role } : {};
  const db = getPrisma();
  const [items, total] = await db.$transaction([
    db.userProfile.findMany({
      where,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        createdAt: true,
        store: { select: { id: true, name: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.userProfile.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function setUserActive(adminId: string, userId: string, isActive: boolean) {
  if (adminId === userId && !isActive) {
    throw new ApiError(400, 'CANNOT_DISABLE_SELF', 'Administrators cannot disable their own account.');
  }
  const result = await getPrisma().userProfile.updateMany({
    where: { id: userId },
    data: { isActive },
  });
  if (result.count === 0) throw new ApiError(404, 'USER_NOT_FOUND', 'User was not found.');
  return { id: userId, isActive };
}

export async function listAdminProducts(page: number, limit: number, status?: ProductStatus) {
  const where: Prisma.ProductWhereInput = status ? { status } : {};
  const db = getPrisma();
  const [items, total] = await db.$transaction([
    db.product.findMany({
      where,
      include: {
        store: { select: { id: true, name: true, slug: true, status: true } },
        category: { select: { id: true, name: true, slug: true, isActive: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.product.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function updateAdminProduct(id: string, input: ProductUpdate) {
  const product = await getPrisma().product.findUnique({
    where: { id },
    include: { store: true, category: true },
  });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');

  let targetCategoryActive = product.category.isActive;
  if (input.categoryId) {
    const category = await getPrisma().category.findFirst({
      where: { id: input.categoryId, isActive: true },
    });
    if (!category) throw new ApiError(400, 'CATEGORY_UNAVAILABLE', 'The selected category is unavailable.');
    targetCategoryActive = true;
  }
  if (
    input.status === ProductStatus.ACTIVE
    && (product.store.status !== StoreStatus.APPROVED || !targetCategoryActive)
  ) {
    throw new ApiError(409, 'PRODUCT_NOT_READY', 'An approved store and active category are required before activating this product.');
  }

  return getPrisma().product.update({
    where: { id },
    data: {
      ...input,
      ...(input.price !== undefined ? { price: input.price.toFixed(2) } : {}),
    },
  });
}

export async function getAdminProduct(id: string) {
  const product = await getPrisma().product.findUnique({
    where: { id },
    include: {
      store: { select: { id: true, name: true, slug: true, status: true } },
      category: { select: { id: true, name: true, slug: true, isActive: true } },
    },
  });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');
  return product;
}

