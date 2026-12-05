import { handleApi, success } from '@/lib/api/http';
import { listCategories } from '@/lib/services/catalog';

export async function GET() {
  return handleApi(async () => success({ categories: await listCategories() }));
}
