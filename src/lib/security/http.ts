// Shared HTTP helpers for API routes: consistent JSON errors (never echoing internal details),
// same-origin checks and bounded body reading.

import { NextResponse } from 'next/server';

const NO_STORE = { 'Cache-Control': 'no-store' };

export function jsonError(
  status: number,
  code: string,
  message: string,
  extraHeaders: Record<string, string> = {}
): NextResponse {
  return NextResponse.json({ error: message, code }, { status, headers: { ...NO_STORE, ...extraHeaders } });
}

/**
 * Browsers always send Origin on cross-site POSTs. If it is present and does not match this
 * host, the request came from another website and is rejected. Requests without Origin
 * (curl, server-to-server) are still subject to rate limiting and validation.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return host !== null && new URL(origin).host === host;
  } catch {
    return false;
  }
}

export type BodyResult =
  | { ok: true; json: unknown }
  | { ok: false; status: number; code: string; message: string };

/** Reads and parses a JSON body, enforcing a byte limit on the actual text received. */
export async function readJsonBody(request: Request, maxBytes: number): Promise<BodyResult> {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return { ok: false, status: 415, code: 'unsupported_media_type', message: 'Content-Type must be application/json.' };
  }
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, status: 413, code: 'payload_too_large', message: 'Request body is too large.' };
  }
  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, status: 400, code: 'invalid_body', message: 'Request body could not be read.' };
  }
  if (new TextEncoder().encode(text).length > maxBytes) {
    return { ok: false, status: 413, code: 'payload_too_large', message: 'Request body is too large.' };
  }
  try {
    return { ok: true, json: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, code: 'invalid_json', message: 'Request body is not valid JSON.' };
  }
}
