import { NextResponse } from 'next/server';
import { Prisma } from '@/generated/prisma/client';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function requireUuid(value: string, entity: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new ApiError(400, 'INVALID_ID', `${entity} id must be a UUID.`);
  }
  return value;
}

export function success<T>(data: T, status = 200) {
  return NextResponse.json(
    { data, error: null },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function handleApi(
  handler: () => Promise<NextResponse>,
): Promise<NextResponse> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { data: null, error: { code: error.code, message: error.message, details: error.details ?? null } },
        { status: error.status, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return apiError(409, 'CONFLICT', 'A record with the supplied unique value already exists.');
      }
      if (error.code === 'P2025') {
        return apiError(404, 'NOT_FOUND', 'The requested record was not found.');
      }
    }

    console.error('Unhandled API error:', error);
    return apiError(500, 'INTERNAL_ERROR', 'An unexpected server error occurred.');
  }
}

export function apiError(status: number, code: string, message: string) {
  return NextResponse.json(
    { data: null, error: { code, message, details: null } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}
