import { handleApi, success } from '@/lib/api/http';
import { loginSchema } from '@/lib/api/schemas';
import { parseBody } from '@/lib/api/validation';
import { login } from '@/lib/services/auth';

export async function POST(request: Request) {
  return handleApi(async () => {
    const input = await parseBody(request, loginSchema);
    return success(await login(input.email, input.password));
  });
}
