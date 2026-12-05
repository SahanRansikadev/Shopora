import type { NextRequest } from 'next/server';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';

export async function GET(request: NextRequest) {
  return handleApi(async () => success({ profile: await requireUser(request) }));
}
