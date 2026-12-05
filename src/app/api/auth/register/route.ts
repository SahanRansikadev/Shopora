import { handleApi, success } from '@/lib/api/http';
import { parseBody } from '@/lib/api/validation';
import { registerSchema } from '@/lib/api/schemas';
import { register } from '@/lib/services/auth';

export async function POST(request: Request) {
  return handleApi(async () => {
    const input = await parseBody(request, registerSchema);
    const result = await register(input);
    return success(result.body, result.status);
  });
}
