import { handleApi, requireUuid, success } from '@/lib/api/http';
import { getProduct } from '@/lib/services/catalog';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const { id } = await params;
    return success({ product: await getProduct(requireUuid(id, 'Product')) });
  });
}
