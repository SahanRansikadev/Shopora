import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as typeof globalThis & {
  shoporaPrisma?: PrismaClient;
};

export function getPrisma(): PrismaClient {
  if (globalForPrisma.shoporaPrisma) return globalForPrisma.shoporaPrisma;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required for database access.');
  }

  globalForPrisma.shoporaPrisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  return globalForPrisma.shoporaPrisma;
}
