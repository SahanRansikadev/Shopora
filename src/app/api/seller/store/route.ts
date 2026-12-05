import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { sellerApplicationSchema, storeUpdateSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { applyForSeller, getSellerStore, updateSellerStore } from '@/lib/services/stores';

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request);
    return success({ store: await getSellerStore(user.id) });
  });
}

export async function PATCH(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request, [UserRole.SELLER]);
    const input = await parseBody(request, storeUpdateSchema);
    return success({ store: await updateSellerStore(user.id, input) });
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request);
    const input = await parseBody(request, sellerApplicationSchema);
    return success({ store: await applyForSeller(user.id, input) }, 201);
  });
}
