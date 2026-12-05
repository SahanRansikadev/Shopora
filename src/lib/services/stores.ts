import { StoreStatus } from '@/generated/prisma/client';
import type { z } from 'zod';
import type { storeUpdateSchema, storeModerationSchema } from '@/lib/api/schemas';
import { ApiError } from '@/lib/api/http';
import { getPrisma } from '@/lib/prisma';

type StoreUpdate = z.output<typeof storeUpdateSchema>;
type StoreModeration = z.output<typeof storeModerationSchema>;

export async function getSellerStore(ownerId: string) {
  const store = await getPrisma().sellerStore.findUnique({
    where: { ownerId },
    include: { _count: { select: { products: true, orders: true } } },
  });
  if (!store) throw new ApiError(404, 'STORE_NOT_FOUND', 'Seller store was not found.');
  return store;
}

export async function updateSellerStore(ownerId: string, input: StoreUpdate) {
  const store = await getPrisma().sellerStore.findUnique({ where: { ownerId } });
  if (!store) throw new ApiError(404, 'STORE_NOT_FOUND', 'Seller store was not found.');
  return getPrisma().sellerStore.update({ where: { id: store.id }, data: input });
}

export async function listAdminStores(page: number, limit: number, status?: StoreStatus) {
  const where = status ? { status } : {};
  const db = getPrisma();
  const [items, total] = await db.$transaction([
    db.sellerStore.findMany({
      where,
      include: {
        owner: { select: { id: true, email: true, fullName: true, isActive: true } },
        _count: { select: { products: true, orders: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.sellerStore.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function moderateStore(adminId: string, id: string, input: StoreModeration) {
  const store = await getPrisma().sellerStore.findUnique({ where: { id } });
  if (!store) throw new ApiError(404, 'STORE_NOT_FOUND', 'Seller store was not found.');

  return getPrisma().sellerStore.update({
    where: { id },
    data: {
      status: input.status,
      rejectionReason: input.status === StoreStatus.REJECTED ? input.rejectionReason : null,
      approvedById: input.status === StoreStatus.APPROVED ? adminId : null,
      approvedAt: input.status === StoreStatus.APPROVED ? new Date() : null,
    },
  });
}
