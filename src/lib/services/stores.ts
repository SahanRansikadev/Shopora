import { ProductStatus, StoreStatus, StoreType, UserRole } from '@/generated/prisma/client';
import type { z } from 'zod';
import type {
  adminStoreUpdateSchema,
  sellerApplicationSchema,
  storeUpdateSchema,
  storeModerationSchema,
} from '@/lib/api/schemas';
import { ApiError } from '@/lib/api/http';
import { getPrisma } from '@/lib/prisma';
import type { StoreType as StoreTypeValue } from '@/lib/store-types';

type StoreUpdate = z.output<typeof storeUpdateSchema>;
type StoreModeration = z.output<typeof storeModerationSchema>;
type SellerApplication = z.output<typeof sellerApplicationSchema>;
type AdminStoreUpdate = z.output<typeof adminStoreUpdateSchema>;
type ApprovedStoreTypes = z.output<typeof import('@/lib/api/schemas').approveStoreTypesSchema>;

function createStoreSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140) || 'shop';
}

async function createUniqueStoreSlug(name: string) {
  const db = getPrisma();
  const baseSlug = createStoreSlug(name);
  let slug = baseSlug;
  let suffix = 2;
  while (await db.sellerStore.findUnique({ where: { slug } })) {
    const suffixText = `-${suffix}`;
    slug = `${baseSlug.slice(0, 140 - suffixText.length)}${suffixText}`;
    suffix += 1;
  }
  return slug;
}

export async function applyForSeller(ownerId: string, input: SellerApplication) {
  const db = getPrisma();
  const owner = await db.userProfile.findUnique({ where: { id: ownerId }, select: { role: true } });
  if (!owner) throw new ApiError(404, 'USER_NOT_FOUND', 'Account was not found.');
  if (owner.role === UserRole.SELLER) {
    throw new ApiError(409, 'ALREADY_SELLER', 'This account is already an approved seller.');
  }
  if (owner.role !== UserRole.CUSTOMER) {
    throw new ApiError(403, 'CUSTOMER_ACCOUNT_REQUIRED', 'Only customer accounts can apply to become sellers.');
  }

  const existing = await db.sellerStore.findUnique({ where: { ownerId } });
  if (existing && !existing.isRemoved) {
    if (existing.status === StoreStatus.APPROVED) {
      throw new ApiError(409, 'ALREADY_SELLER', 'This account already has an approved store.');
    }
    if (existing.status === StoreStatus.PENDING) {
      throw new ApiError(409, 'APPLICATION_PENDING', 'Your seller application is already pending.');
    }
  }

  const slug = existing ? existing.slug : await createUniqueStoreSlug(input.name);
  const store = await db.sellerStore.upsert({
    where: { ownerId },
    create: {
      ownerId,
      name: input.name,
      slug,
      description: input.description,
      imageUrl: input.imageUrl,
      registrationNumber: input.registrationNumber,
      location: input.location,
      storeType: input.storeTypes[0] as StoreType,
      pendingTypes: input.storeTypes as StoreType[],
      approvedTypes: [],
      status: StoreStatus.PENDING,
      isRemoved: false,
    },
    update: {
      name: input.name,
      description: input.description,
      imageUrl: input.imageUrl,
      registrationNumber: input.registrationNumber,
      location: input.location,
      storeType: input.storeTypes[0] as StoreType,
      pendingTypes: input.storeTypes as StoreType[],
      approvedTypes: [],
      status: StoreStatus.PENDING,
      rejectionReason: null,
      approvedById: null,
      approvedAt: null,
      isRemoved: false,
    },
  });
  return store;
}

export async function getSellerStore(ownerId: string) {
  const store = await getPrisma().sellerStore.findUnique({
    where: { ownerId },
    include: { _count: { select: { products: true, orders: true } } },
  });
  if (!store || store.isRemoved) throw new ApiError(404, 'STORE_NOT_FOUND', 'Seller store was not found.');
  return store;
}

export async function updateSellerStore(ownerId: string, input: StoreUpdate) {
  const db = getPrisma();
  const store = await db.sellerStore.findUnique({ where: { ownerId } });
  if (!store || store.isRemoved) throw new ApiError(404, 'STORE_NOT_FOUND', 'Seller store was not found.');
  const { requestTypes = [], ...storeData } = input;
  const pendingTypes = [...new Set([
    ...store.pendingTypes,
    ...requestTypes.filter((type) => !store.approvedTypes.includes(type as StoreType)),
  ])];
  return db.sellerStore.update({
    where: { id: store.id },
    data: {
      ...storeData,
      pendingTypes: pendingTypes as StoreType[],
    },
  });
}

export async function listAdminStores(page: number, limit: number, status?: StoreStatus) {
  const where = { isRemoved: false, ...(status ? { status } : {}) };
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

export async function updateAdminStore(id: string, input: AdminStoreUpdate) {
  const db = getPrisma();
  const store = await db.sellerStore.findFirst({ where: { id, isRemoved: false } });
  if (!store) throw new ApiError(404, 'STORE_NOT_FOUND', 'Seller store was not found.');
  const duplicateSlug = await db.sellerStore.findFirst({
    where: { slug: input.slug, NOT: { id } },
    select: { id: true },
  });
  if (duplicateSlug) throw new ApiError(409, 'STORE_SLUG_TAKEN', 'That store URL is already in use.');

  return db.sellerStore.update({
    where: { id },
    data: {
      name: input.name,
      slug: input.slug,
      registrationNumber: input.registrationNumber,
      location: input.location,
      storeType: input.storeType as StoreType,
      description: input.description,
      imageUrl: input.imageUrl,
    },
  });
}

export async function approveAdminStoreTypes(adminId: string, id: string, input: ApprovedStoreTypes) {
  const db = getPrisma();
  const store = await db.sellerStore.findFirst({
    where: { id, isRemoved: false, status: StoreStatus.APPROVED },
  });
  if (!store) throw new ApiError(404, 'STORE_NOT_FOUND', 'Approved seller store was not found.');

  const requested = input.approveTypes as StoreTypeValue[];
  if (requested.some((type) => !store.pendingTypes.includes(type as StoreType))) {
    throw new ApiError(400, 'STORE_TYPE_NOT_PENDING', 'One or more selected store types are not pending approval.');
  }
  const approvedTypes = [...new Set([...store.approvedTypes, ...requested])];
  const pendingTypes = store.pendingTypes.filter((type) => !requested.includes(type as StoreTypeValue));
  return db.sellerStore.update({
    where: { id },
    data: {
      approvedTypes,
      pendingTypes,
      approvedById: adminId,
      approvedAt: new Date(),
    },
  });
}

export async function removeAdminStore(id: string) {
  const db = getPrisma();
  const store = await db.sellerStore.findFirst({ where: { id, isRemoved: false } });
  if (!store) throw new ApiError(404, 'STORE_NOT_FOUND', 'Seller store was not found.');

  await db.$transaction([
    db.sellerStore.update({
      where: { id },
      data: {
        isRemoved: true,
        status: StoreStatus.REJECTED,
        rejectionReason: 'Seller access was removed by an administrator.',
        approvedById: null,
        approvedAt: null,
      },
    }),
    db.userProfile.update({
      where: { id: store.ownerId },
      data: { role: UserRole.CUSTOMER },
    }),
    db.product.updateMany({
      where: { storeId: id },
      data: { status: ProductStatus.ARCHIVED },
    }),
  ]);
  return { id, removed: true };
}

export async function moderateStore(adminId: string, id: string, input: StoreModeration) {
  const db = getPrisma();
  const store = await db.sellerStore.findFirst({ where: { id, isRemoved: false } });
  if (!store) throw new ApiError(404, 'STORE_NOT_FOUND', 'Seller store was not found.');

  return db.$transaction(async (transaction) => {
    const updatedStore = await transaction.sellerStore.update({
      where: { id },
      data: {
        status: input.status,
        ...(input.status === StoreStatus.APPROVED ? {
          approvedTypes: [...new Set([...store.approvedTypes, ...store.pendingTypes])],
          pendingTypes: [],
        } : {}),
        rejectionReason: input.status === StoreStatus.REJECTED ? input.rejectionReason : null,
        approvedById: input.status === StoreStatus.APPROVED ? adminId : null,
        approvedAt: input.status === StoreStatus.APPROVED ? new Date() : null,
      },
    });

    if (input.status === StoreStatus.APPROVED) {
      await transaction.userProfile.update({
        where: { id: store.ownerId },
        data: { role: UserRole.SELLER },
      });
    }

    return updatedStore;
  });
}
