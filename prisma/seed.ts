import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { createClient } from '@supabase/supabase-js';
import { PrismaClient, UserRole } from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required to seed the database.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const categories = [
  { name: 'Clothing & Accessories', slug: 'clothing-accessories' },
  { name: 'Home & Living', slug: 'home-living' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care' },
  { name: 'Books & Stationery', slug: 'books-stationery' },
  { name: 'Food & Grocery', slug: 'food-grocery' },
  { name: 'Sports & Outdoors', slug: 'sports-outdoors' },
  { name: 'Handmade & Crafts', slug: 'handmade-crafts' },
  { name: 'Other', slug: 'other' },
];

async function main() {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      create: category,
      update: { name: category.name, isActive: true },
    });
  }

  const adminId = process.env.SEED_ADMIN_USER_ID;
  if (adminId) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const email = process.env.SEED_ADMIN_EMAIL;
    const fullName = process.env.SEED_ADMIN_FULL_NAME;
    if (!supabaseUrl || !serviceRoleKey || !email || !fullName) {
      throw new Error('SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_ADMIN_EMAIL, and SEED_ADMIN_FULL_NAME are required with SEED_ADMIN_USER_ID.');
    }
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await supabase.auth.admin.getUserById(adminId);
    if (error) throw new Error(`Could not verify seed admin in Supabase Auth: ${error.message}`);
    if (!data.user || data.user.email?.toLowerCase() !== email.toLowerCase()) {
      throw new Error('SEED_ADMIN_USER_ID must match an existing Supabase Auth user with SEED_ADMIN_EMAIL.');
    }

    await prisma.userProfile.upsert({
      where: { id: adminId },
      create: { id: adminId, email, fullName, role: UserRole.ADMIN },
      update: { email, fullName, role: UserRole.ADMIN, isActive: true },
    });
  }

  console.log(`Seeded ${categories.length} categories${adminId ? ' and promoted the configured admin' : ''}.`);
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
