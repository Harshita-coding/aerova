import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchAirQualityData, parseOpenMeteoResponse, UpstreamDataError } from '../../src/lib/aqi/openMeteo';

// 72 local hours from 2026-11-28T00:00 (IST, UTC+5:30)
function response(overrides: Record<string, unknown> = {}, mutate?: (h: Record<string, (number | null)[]>) => void) {
  const time: string[] = [];
  const base: Record<string, (number | null)[]> = { pm2_5: [], pm10: [], nitrogen_dioxide: [], ozone: [], carbon_monoxide: [], sulphur_dioxide: [] };
  for (let i = 0; i < 72; i++) {
    const day = 28 + Math.floor(i / 24);
    time.push(`2026-11-${day}T${String(i % 24).padStart(2, '0')}:00`);
    base.pm2_5.push(50 + (i % 24));
    base.pm10.push(80 + (i % 24));
    base.nitrogen_dioxide.push(30);
    base.ozone.push(40);
    base.carbon_monoxide.push(500);
    base.sulphur_dioxide.push(10);
  }
  mutate?.(base);
  return { utc_offset_seconds: 19800, timezone: 'Asia/Kolkata', hourly: { time, ...base }, ...overrides };
}

// 08:30 UTC == 14:00 in India
const NOW = new Date('2026-11-28T08:30:00Z');
const parse = (raw: unknown, scale: 'US_EPA' | 'INDIAN_NAQI' = 'US_EPA') => parseOpenMeteoResponse(raw, 'Delhi', 28.6, 77.2, scale, NOW);

describe('Open-Meteo parsing', () => {
  it('starts the forecast at the current hour at the *location* (not UTC)', () => {
    const p = parse(response());
    expect(p.hourly[0].hourLabel).toBe('14:00');
    expect(p.hourly).toHaveLength(24);
    expect(p.hourly[10].hourLabel).toBe('00:00');
    expect(p.dataSource.retrievedAt).toBe('14:00');
    expect(p.dataSource.timezone).toBe('Asia/Kolkata');
  });

  it('reports only provider values: no invented weather fields, no demo flag', () => {
    const p = parse(response());
    expect(p.current.pollutants.pm2_5).toBe(64);
    expect(p.current).not.toHaveProperty('temperature');
    expect(p.current).not.toHaveProperty('relativeHumidity');
    expect(p.current).not.toHaveProperty('windSpeed');
    expect(p.dataSource.isDemoFallback).toBe(false);
    expect(p.location).not.toHaveProperty('country');
  });

  it('prefers the provider "current" block and shows its local observation time', () => {
    const p = parse(response({ current: { time: '2026-11-28T14:15', pm2_5: 77.44, pm10: 120 } }));
    expect(p.current.pollutants.pm2_5).toBe(77.4);
    expect(p.dataSource.observedAt).toBe('14:15');
  });

  it('never turns a missing reading into zero', () => {
    const p = parse(
      response({}, (h) => {
        h.nitrogen_dioxide[14] = null;
        h.ozone[14] = null;
        h.carbon_monoxide[14] = null;
        h.pm2_5[15] = null; // particulate hole -> that hour is skipped
      })
    );
    expect(p.current.pollutants.nitrogen_dioxide).toBeUndefined();
    expect(p.current.pollutants.ozone).toBeUndefined();
    expect(p.current.pollutants.carbon_monoxide).toBeUndefined();
    expect(p.hourly.map((h) => h.hourLabel)).not.toContain('15:00');
    expect(p.hourly.every((h) => h.pm2_5 > 0)).toBe(true);
  });

  it('throws instead of fabricating when there is no usable data', () => {
    expect(() => parse({})).toThrow(UpstreamDataError);
    expect(() => parse(null)).toThrow(UpstreamDataError);
    expect(() => parse(response({}, (h) => h.pm2_5.fill(null)))).toThrow(/usable particulate/);
    expect(() => parse(response({ utc_offset_seconds: 0 }, undefined), 'US_EPA')).not.toThrow();
    const stale = response();
    (stale.hourly.time as string[]).fill('2020-01-01T00:00');
    expect(() => parse(stale)).toThrow(/current hour/);
  });

  it('exposes the clean-air window with its display range', () => {
    const p = parse(response());
    expect(p.cleanAirWindows).toHaveLength(1);
    expect(p.cleanAirWindows[0].displayRange).toBe(`${p.cleanAirWindows[0].startHour} – ${p.cleanAirWindows[0].endHour}`);
    expect(p.hourly.filter((h) => h.isCleanestWindow)).toHaveLength(3);
  });

  it('honours the requested AQI scale', () => {
    expect(parse(response(), 'INDIAN_NAQI').current.aqi.scaleUsed).toBe('INDIAN_NAQI');
  });
});

describe('fetchAirQualityData', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('builds a safe URL with rounded coordinates', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(response()), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
    await fetchAirQualityData(28.630412, 77.217733, 'X', 'US_EPA');
    vi.useRealTimers();
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.searchParams.get('latitude')).toBe('28.63');
    expect(url.searchParams.get('longitude')).toBe('77.22');
    expect(url.searchParams.get('timezone')).toBe('auto');
  });

  it.each([
    ['http', () => new Response('x', { status: 500 })],
    ['invalid_response', () => new Response('<html>', { status: 200 })],
  ])('maps %s failures to UpstreamDataError', async (kind, make) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(make()));
    await expect(fetchAirQualityData(1, 1, 'X')).rejects.toMatchObject({ kind });
  });

  it('maps network errors and timeouts', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('boom')));
    await expect(fetchAirQualityData(1, 1, 'X')).rejects.toMatchObject({ kind: 'network' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Object.assign(new Error('a'), { name: 'AbortError' })));
    await expect(fetchAirQualityData(1, 1, 'X')).rejects.toMatchObject({ kind: 'timeout' });
  });
});
