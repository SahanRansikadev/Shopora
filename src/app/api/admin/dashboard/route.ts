import type { NextRequest } from 'next/server';
import { UserRole } from '@/generated/prisma/client';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { getAdminDashboard } from '@/lib/services/admin';

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireUser(request, [UserRole.ADMIN]);
    return success({ dashboard: await getAdminDashboard() });
  });
}
