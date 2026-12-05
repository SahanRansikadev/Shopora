import type { NextRequest } from 'next/server';
import { requireUser } from '@/lib/api/auth';
import { handleApi, success } from '@/lib/api/http';
import { profileUpdateSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { getPrisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return handleApi(async () => success({ profile: await requireUser(request) }));
}

export async function PATCH(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(request);
    const input = await parseBody(request, profileUpdateSchema);
    const profile = await getPrisma().userProfile.update({
      where: { id: user.id },
      data: input,
    });
    return success({ profile });
  });
}
