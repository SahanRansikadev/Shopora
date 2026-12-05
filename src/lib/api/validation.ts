import { z } from 'zod';
import { ApiError } from './http';

export async function parseBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.output<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed.', parsed.error.issues.map(
      ({ code, message, path }) => ({ code, message, path }),
    ));
  }

  return parsed.data;
}

export function parseQuery<T extends z.ZodType>(
  url: string,
  schema: T,
): z.output<T> {
  const parsed = schema.safeParse(Object.fromEntries(new URL(url).searchParams.entries()));
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Query validation failed.', parsed.error.issues.map(
      ({ code, message, path }) => ({ code, message, path }),
    ));
  }

  return parsed.data;
}
