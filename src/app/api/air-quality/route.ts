import { NextRequest, NextResponse } from 'next/server';
import { fetchAirQualityData, UpstreamDataError } from '@/lib/aqi/openMeteo';
import { getClientIp, checkRateLimit } from '@/lib/security/rateLimit';
import { jsonError } from '@/lib/security/http';
import { isAqiScale } from '@/types/airQuality';
import { sanitizeLine } from '@/lib/utils/sanitize';

export const dynamic = 'force-dynamic';

const RATE_LIMIT = { limit: 60, windowMs: 60_000 };
const DEFAULT_NAME = 'Selected location';

/** Parses a decimal coordinate strictly (parseFloat would accept "12abc"). */
function parseCoordinate(raw: string | null, min: number, max: number): number | null {
  if (raw === null || !/^-?\d{1,3}(\.\d{1,8})?$/.test(raw.trim())) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= min && value <= max ? value : null;
}

export async function GET(request: NextRequest) {
  const rate = checkRateLimit(`air:${getClientIp(request.headers)}`, RATE_LIMIT);
  if (!rate.allowed) {
    return jsonError(429, 'rate_limited', 'Too many requests. Please wait a moment and try again.', {
      'Retry-After': String(rate.retryAfterSeconds),
    });
  }

  const params = request.nextUrl.searchParams;
  const lat = parseCoordinate(params.get('lat'), -90, 90);
  const lon = parseCoordinate(params.get('lon'), -180, 180);
  if (lat === null || lon === null) {
    return jsonError(400, 'invalid_coordinates', 'lat must be between -90 and 90 and lon between -180 and 180.');
  }

  const scale = params.get('scale') ?? 'US_EPA';
  if (!isAqiScale(scale)) {
    return jsonError(400, 'invalid_scale', 'scale must be one of US_EPA, INDIAN_NAQI, EUROPEAN_AQI.');
  }

  const name = sanitizeLine(params.get('name'), 80) || DEFAULT_NAME;

  try {
    const data = await fetchAirQualityData(lat, lon, name, scale);
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600' },
    });
  } catch (error) {
    if (error instanceof UpstreamDataError) {
      console.error(`AEROVA /api/air-quality upstream failure: ${error.kind}`);
      const status = error.kind === 'timeout' ? 504 : 502;
      return jsonError(status, 'upstream_unavailable', 'Live air-quality data is temporarily unavailable.');
    }
    console.error('AEROVA /api/air-quality failed:', error instanceof Error ? error.name : 'UnknownError');
    return jsonError(500, 'internal_error', 'Failed to retrieve air quality data.');
  }
}
