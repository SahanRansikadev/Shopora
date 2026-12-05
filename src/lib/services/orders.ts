import { OrderStatus, ProductStatus, StoreStatus, type OrderStatus as OrderStatusType } from '@/generated/prisma/client';
import type { z } from 'zod';
import { ApiError } from '@/lib/api/http';
import { paginationSchema, orderStatusSchema } from '@/lib/api/schemas';
import { getPrisma } from '@/lib/prisma';
import { priceInCents, formatCents } from './cart';

type OrderStatusUpdate = z.output<typeof orderStatusSchema>;
type Page = z.output<typeof paginationSchema>;

const transitions: Record<OrderStatusType, OrderStatusType[]> = {
  PENDING: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  CONFIRMED: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  PROCESSING: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.DELIVERED],
  DELIVERED: [],
  CANCELLED: [],
};

export async function createOrdersFromCart(customerId: string) {
  const db = getPrisma();
  const cart = await db.cart.findUnique({
    where: { userId: customerId },
    include: {
      items: {
        include: {
          product: {
            include: {
              store: { include: { owner: { select: { isActive: true } } } },
              category: { select: { isActive: true } },
            },
          },
        },
      },
    },
  });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'CART_EMPTY', 'Add available products to your cart before placing an order.');
  }

  const groups = new Map<string, typeof cart.items>();
  for (const item of cart.items) {
    if (
      item.product.status !== ProductStatus.ACTIVE
      || item.product.store.status !== StoreStatus.APPROVED
      || !item.product.store.owner.isActive
      || !item.product.category.isActive
      || item.quantity > item.product.stock
    ) {
      throw new ApiError(409, 'CART_ITEM_UNAVAILABLE', 'A cart item is unavailable or has insufficient stock.');
    }
    const items = groups.get(item.product.storeId) ?? [];
    items.push(item);
    groups.set(item.product.storeId, items);
  }

  return db.$transaction(async (transaction) => {
    const orders = [];
    for (const [storeId, items] of groups) {
      let totalCents = BigInt(0);
      for (const item of items) {
        totalCents += priceInCents(item.product.price) * BigInt(item.quantity);
      }
      if (totalCents > BigInt(9999999999)) {
        throw new ApiError(400, 'ORDER_TOTAL_TOO_LARGE', 'The order total exceeds the supported maximum.');
      }

      for (const item of items) {
        const reserved = await transaction.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity },
            status: ProductStatus.ACTIVE,
            store: { status: StoreStatus.APPROVED, owner: { isActive: true } },
            category: { isActive: true },
          },
          data: { stock: { decrement: item.quantity } },
        });
        if (reserved.count !== 1) {
          throw new ApiError(409, 'STOCK_CHANGED', 'Stock changed while placing the order. Review your cart and try again.');
        }
      }

      orders.push(await transaction.order.create({
        data: {
          customerId,
          storeId,
          total: formatCents(totalCents),
          items: {
            create: items.map((item) => ({
              productId: item.productId,
              productName: item.product.name,
              unitPrice: item.product.price.toString(),
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true, store: { select: { id: true, name: true, slug: true } } },
      }));
    }

    await transaction.cartItem.deleteMany({ where: { cartId: cart.id } });
    return orders;
  });
}

export async function listCustomerOrders(customerId: string, page: Page) {
  const where = { customerId };
  const db = getPrisma();
  const [items, total] = await db.$transaction([
    db.order.findMany({
      where,
      include: { store: { select: { id: true, name: true, slug: true } }, items: true },
      orderBy: { createdAt: 'desc' },
      skip: (page.page - 1) * page.limit,
      take: page.limit,
    }),
    db.order.count({ where }),
  ]);
  return { items, pagination: { ...page, total, pages: Math.ceil(total / page.limit) } };
}

export async function getCustomerOrder(customerId: string, orderId: string) {
  const order = await getPrisma().order.findFirst({
    where: { id: orderId, customerId },
    include: { store: { select: { id: true, name: true, slug: true } }, items: true },
  });
  if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order was not found.');
  return order;
}

export async function listSellerOrders(ownerId: string, page: Page) {
  const store = await getPrisma().sellerStore.findUnique({ where: { ownerId } });
  if (!store) throw new ApiError(404, 'STORE_NOT_FOUND', 'Seller store was not found.');

  const where = { storeId: store.id };
  const db = getPrisma();
  const [items, total] = await db.$transaction([
    db.order.findMany({
      where,
      include: {
        customer: { select: { id: true, fullName: true, email: true } },
        items: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (page.page - 1) * page.limit,
      take: page.limit,
    }),
    db.order.count({ where }),
  ]);
  return { items, pagination: { ...page, total, pages: Math.ceil(total / page.limit) } };
}

export async function listAdminOrders(page: Page, status?: OrderStatusType) {
  const where = status ? { status } : {};
  const db = getPrisma();
  const [items, total] = await db.$transaction([
    db.order.findMany({
      where,
      include: {
        customer: { select: { id: true, fullName: true, email: true } },
        store: { select: { id: true, name: true, slug: true } },
        items: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (page.page - 1) * page.limit,
      take: page.limit,
    }),
    db.order.count({ where }),
  ]);
  return { items, pagination: { ...page, total, pages: Math.ceil(total / page.limit) } };
}

export async function updateOrderStatus(
  orderId: string,
  input: OrderStatusUpdate,
  ownerId?: string,
  customerId?: string,
) {
  const db = getPrisma();
  return db.$transaction(async (transaction) => {
    const order = await transaction.order.findFirst({
      where: {
        id: orderId,
        ...(ownerId ? { store: { ownerId } } : {}),
        ...(customerId ? { customerId } : {}),
      },
      include: { items: true },
    });
    if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order was not found.');
    if (input.status !== order.status && !transitions[order.status].includes(input.status)) {
      throw new ApiError(409, 'INVALID_ORDER_TRANSITION', `Order cannot move from ${order.status} to ${input.status}.`);
    }

    const updated = await transaction.order.updateMany({
      where: { id: order.id, status: order.status },
      data: {
        status: input.status,
        ...(input.trackingNote !== undefined ? { trackingNote: input.trackingNote } : {}),
      },
    });
    if (updated.count !== 1) {
      throw new ApiError(409, 'ORDER_UPDATED_CONCURRENTLY', 'The order changed while you were updating it. Reload and try again.');
    }

    if (input.status === OrderStatus.CANCELLED && order.status !== OrderStatus.CANCELLED) {
      for (const item of order.items) {
        if (item.productId) {
          await transaction.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }

    return transaction.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { items: true, store: { select: { id: true, name: true, slug: true } } },
    });
  });
}
