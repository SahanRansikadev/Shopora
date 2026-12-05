import { ProductStatus, StoreStatus } from '@/generated/prisma/client';
import { ApiError } from '@/lib/api/http';
import { getPrisma } from '@/lib/prisma';

function priceInCents(price: { toString(): string }) {
  const [whole, fraction = ''] = price.toString().split('.');
  return BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, '0').slice(0, 2));
}

function formatCents(cents: bigint) {
  return `${cents / BigInt(100)}.${(cents % BigInt(100)).toString().padStart(2, '0')}`;
}

function cartTotal(items: Array<{ quantity: number; product: { price: { toString(): string } } }>) {
  return formatCents(items.reduce(
    (total, item) => total + priceInCents(item.product.price) * BigInt(item.quantity),
    BigInt(0),
  ));
}

export async function getCart(userId: string) {
  const cart = await getPrisma().cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          product: {
            include: {
              store: { select: { id: true, name: true, slug: true, status: true } },
              category: { select: { id: true, name: true, slug: true } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });
  const items = cart?.items ?? [];
  return { id: cart?.id ?? null, items, total: cartTotal(items) };
}

export async function addCartItem(userId: string, productId: string, quantity: number) {
  const db = getPrisma();
  const product = await db.product.findFirst({
    where: {
      id: productId,
      status: ProductStatus.ACTIVE,
      store: { status: StoreStatus.APPROVED },
    },
  });
  if (!product) throw new ApiError(404, 'PRODUCT_UNAVAILABLE', 'Product is not available.');

  const cart = await db.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
  const existing = await db.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });
  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  if (nextQuantity > product.stock) {
    throw new ApiError(409, 'INSUFFICIENT_STOCK', 'Requested quantity exceeds available stock.');
  }

  await db.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId } },
    create: { cartId: cart.id, productId, quantity },
    update: { quantity: nextQuantity },
  });
  return getCart(userId);
}

export async function updateCartItem(userId: string, itemId: string, quantity: number) {
  const db = getPrisma();
  const cart = await db.cart.findUnique({ where: { userId } });
  const item = cart ? await db.cartItem.findFirst({
    where: { id: itemId, cartId: cart.id },
    include: {
      product: {
        include: {
          store: { select: { status: true, owner: { select: { isActive: true } } } },
          category: { select: { isActive: true } },
        },
      },
    },
  }) : null;
  if (!item) throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.');
  if (
    item.product.status !== ProductStatus.ACTIVE
    || item.product.store.status !== StoreStatus.APPROVED
    || !item.product.store.owner.isActive
    || !item.product.category.isActive
    || item.product.stock < quantity
  ) {
    throw new ApiError(409, 'INSUFFICIENT_STOCK', 'Requested quantity is no longer available.');
  }

  await db.cartItem.update({ where: { id: item.id }, data: { quantity } });
  return getCart(userId);
}

export async function removeCartItem(userId: string, itemId: string) {
  const cart = await getPrisma().cart.findUnique({ where: { userId } });
  if (!cart) throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.');
  const result = await getPrisma().cartItem.deleteMany({
    where: { id: itemId, cartId: cart.id },
  });
  if (result.count === 0) throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.');
  return getCart(userId);
}

export { cartTotal, formatCents, priceInCents };
