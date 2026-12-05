import { handleApi, success } from '@/lib/api/http';
import { refreshSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { refreshSession } from '@/lib/services/auth';

export async function POST(request: Request) {
  return handleApi(async () => {
    const input = await parseBody(request, refreshSchema);
    return success({ session: await refreshSession(input.refreshToken) });
  });
}
