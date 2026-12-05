import { z } from 'zod';
import { handleApi, success } from '@/lib/api/http';
import { parseQuery } from '@/lib/api/validation';
import { listProducts } from '@/lib/services/catalog';

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
  categoryId: z.string().uuid().optional(),
});

export async function GET(request: Request) {
  return handleApi(async () => {
    const query = parseQuery(request.url, querySchema);
    return success(await listProducts(query));
  });
}
