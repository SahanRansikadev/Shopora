import { z } from 'zod';

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use a lowercase, hyphen-separated slug.');
const uuidSchema = z.string().uuid();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const registerSchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('CUSTOMER'),
    email: z.string().email().max(320),
    password: z.string().min(8).max(72),
    fullName: z.string().trim().min(2).max(120),
  }).strict(),
  z.object({
    role: z.literal('SELLER'),
    email: z.string().email().max(320),
    password: z.string().min(8).max(72),
    fullName: z.string().trim().min(2).max(120),
    storeName: z.string().trim().min(2).max(120),
    storeDescription: z.string().trim().max(5000).optional(),
    storeImageUrl: z.string().url().max(2048).optional(),
  }).strict(),
]);

export const loginSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(72),
}).strict();

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
}).strict();

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(32).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required.');

export const storeUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  slug: slugSchema.max(140).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  imageUrl: z.string().url().max(2048).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required.');

export const productCreateSchema = z.object({
  categoryId: uuidSchema,
  name: z.string().trim().min(2).max(180),
  slug: slugSchema.max(200),
  description: z.string().trim().max(10000).optional(),
  price: z.number().positive().max(99999999.99),
  stock: z.number().int().min(0).max(1000000).default(0),
  imageUrls: z.array(z.string().url().max(2048)).max(10).default([]),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).default('DRAFT'),
}).strict();

export const productUpdateSchema = productCreateSchema.partial()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required.');

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: slugSchema.max(120),
  description: z.string().trim().max(5000).optional(),
}).strict();

export const categoryUpdateSchema = categoryCreateSchema.partial()
  .extend({ isActive: z.boolean().optional() })
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required.');

export const cartItemCreateSchema = z.object({
  productId: uuidSchema,
  quantity: z.number().int().min(1).max(1000).default(1),
}).strict();

export const cartItemUpdateSchema = z.object({
  quantity: z.number().int().min(1).max(1000),
}).strict();

export const orderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
  trackingNote: z.string().trim().max(2000).nullable().optional(),
}).strict();

export const customerOrderCancellationSchema = z.object({
  status: z.literal('CANCELLED'),
}).strict();

export const storeModerationSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  rejectionReason: z.string().trim().max(2000).nullable().optional(),
}).strict().refine(
  (value) => value.status !== 'REJECTED' || Boolean(value.rejectionReason),
  'A rejection reason is required when rejecting a store.',
);

export const accountStatusSchema = z.object({
  isActive: z.boolean(),
}).strict();

