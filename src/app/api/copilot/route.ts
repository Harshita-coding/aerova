import { NextRequest, NextResponse } from 'next/server';
import { askGeminiCopilot } from '@/lib/gemini/client';
import { getClientIp, checkRateLimit } from '@/lib/security/rateLimit';
import { isSameOrigin, jsonError, readJsonBody } from '@/lib/security/http';
import { MAX_BODY_BYTES, parseCopilotRequest } from '@/lib/validation/copilot';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Each call can cost money upstream, so this is the tightest limit in the app.
const RATE_LIMIT = { limit: 12, windowMs: 60_000 };

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return jsonError(403, 'forbidden_origin', 'Cross-origin requests are not allowed.');
  }

  const rate = checkRateLimit(`copilot:${getClientIp(request.headers)}`, RATE_LIMIT);
  if (!rate.allowed) {
    return jsonError(429, 'rate_limited', 'Too many requests. Please wait a moment and try again.', {
      'Retry-After': String(rate.retryAfterSeconds),
    });
  }

  const body = await readJsonBody(request, MAX_BODY_BYTES);
  if (!body.ok) return jsonError(body.status, body.code, body.message);

  const parsed = parseCopilotRequest(body.json);
  if (!parsed.ok) return jsonError(400, 'invalid_request', parsed.error);

  try {
    const { query, airData, profile, history } = parsed.value;
    const result = await askGeminiCopilot(query, airData, profile, history);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    // Log the error class only: messages can contain request data.
    console.error('AEROVA /api/copilot failed:', error instanceof Error ? error.name : 'UnknownError');
    return jsonError(500, 'internal_error', 'Something went wrong processing your question.');
  }
}
