// Open-Meteo Air Quality API client.
//
// Integrity rules:
//  - Only values actually returned by the provider are reported. A missing reading is left
//    undefined (never defaulted to 0, which would read as "clean air").
//  - If live data cannot be obtained or is unusable, an UpstreamDataError is thrown. This module
//    never substitutes simulated data; the UI offers an explicitly-labelled sample mode instead.
//  - All clock times are wall-clock times at the *location* (via the provider's UTC offset).

import {
  AirQualityPayload,
  AQICategory,
  AQIScaleType,
  DailyForecast,
  HourlyAirData,
  PollutantValues,
} from '@/types/airQuality';
import { computeAqi } from './scales';
import { calculateCleanAirWindow } from './windowFinder';

export type UpstreamErrorKind = 'timeout' | 'network' | 'http' | 'invalid_response';

export class UpstreamDataError extends Error {
  constructor(
    public readonly kind: UpstreamErrorKind,
    message: string
  ) {
    super(message);
    this.name = 'UpstreamDataError';
  }
}

type Series = Array<number | null> | undefined;

interface OpenMeteoResponse {
  utc_offset_seconds?: number;
  timezone?: string;
  current_units?: Record<string, string>;
  current?: {
    time?: string;
    pm10?: number | null;
    pm2_5?: number | null;
    carbon_monoxide?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    ozone?: number | null;
  };
  hourly?: {
    time?: string[];
    pm10?: Series;
    pm2_5?: Series;
    carbon_monoxide?: Series;
    nitrogen_dioxide?: Series;
    sulphur_dioxide?: Series;
    ozone?: Series;
  };
}

const API_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const POLLUTANT_FIELDS = 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone';
const REQUEST_TIMEOUT_MS = 6500;
const HOURS_TO_REPORT = 24;
const DEFAULT_UNIT = 'µg/m³';

const round1 = (n: number): number => Math.round(n * 10) / 10;

const present = (n: number | null | undefined): n is number =>
  typeof n === 'number' && Number.isFinite(n);

const optionalRounded = (n: number | null | undefined): number | undefined =>
  present(n) ? round1(n) : undefined;

/** Coordinates are rounded to ~1 km: far finer than the model's resolution, and it improves caching/privacy. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildUrl(latitude: number, longitude: number): string {
  const params = new URLSearchParams({
    latitude: String(roundCoordinate(latitude)),
    longitude: String(roundCoordinate(longitude)),
    current: POLLUTANT_FIELDS,
    hourly: POLLUTANT_FIELDS,
    timezone: 'auto',
    forecast_days: '3',
  });
  return `${API_URL}?${params.toString()}`;
}

async function requestJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      next: { revalidate: 900 },
    });
    if (!res.ok) {
      throw new UpstreamDataError('http', `Open-Meteo responded with HTTP ${res.status}`);
    }
    try {
      return await res.json();
    } catch {
      throw new UpstreamDataError('invalid_response', 'Open-Meteo returned a non-JSON body');
    }
  } catch (error) {
    if (error instanceof UpstreamDataError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new UpstreamDataError('timeout', 'Open-Meteo request timed out');
    }
    throw new UpstreamDataError('network', 'Open-Meteo could not be reached');
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Wall-clock "YYYY-MM-DDTHH" at the location right now. */
function localHourPrefix(now: Date, utcOffsetSeconds: number): string {
  return new Date(now.getTime() + utcOffsetSeconds * 1000).toISOString().slice(0, 13);
}

function mostFrequentCategory(categories: AQICategory[]): AQICategory {
  const counts = new Map<AQICategory, number>();
  for (const c of categories) counts.set(c, (counts.get(c) ?? 0) + 1);
  let best = categories[0];
  for (const [category, count] of Array.from(counts.entries())) {
    if (count > (counts.get(best) ?? 0)) best = category;
  }
  return best;
}

export function parseOpenMeteoResponse(
  raw: unknown,
  locationName: string,
  latitude: number,
  longitude: number,
  scale: AQIScaleType,
  now: Date = new Date()
): AirQualityPayload {
  const data = raw as OpenMeteoResponse | null;
  const hourly = data?.hourly;
  const times = hourly?.time;
  if (!data || !hourly || !Array.isArray(times) || times.length === 0 || !Array.isArray(hourly.pm2_5)) {
    throw new UpstreamDataError('invalid_response', 'Open-Meteo response is missing hourly PM2.5 data');
  }

  const utcOffsetSeconds = typeof data.utc_offset_seconds === 'number' ? data.utc_offset_seconds : 0;
  const prefix = localHourPrefix(now, utcOffsetSeconds);

  // First forecast hour at or after the current local hour (ISO strings sort lexicographically).
  const startIndex = times.findIndex((t) => typeof t === 'string' && t.slice(0, 13) >= prefix);
  if (startIndex === -1) {
    throw new UpstreamDataError('invalid_response', 'Open-Meteo data does not cover the current hour');
  }

  const hourlySlice: HourlyAirData[] = [];
  for (let idx = startIndex; idx < times.length && hourlySlice.length < HOURS_TO_REPORT; idx++) {
    const pm25 = hourly.pm2_5?.[idx];
    const pm10 = hourly.pm10?.[idx];
    // Hours without particulate readings are skipped rather than reported as zero.
    if (!present(pm25) || !present(pm10)) continue;

    const no2 = hourly.nitrogen_dioxide?.[idx];
    const o3 = hourly.ozone?.[idx];
    const computed = computeAqi(
      {
        pm2_5: pm25,
        pm10,
        nitrogen_dioxide: present(no2) ? no2 : undefined,
        ozone: present(o3) ? o3 : undefined,
        carbon_monoxide: present(hourly.carbon_monoxide?.[idx]) ? (hourly.carbon_monoxide?.[idx] as number) : undefined,
        sulphur_dioxide: present(hourly.sulphur_dioxide?.[idx]) ? (hourly.sulphur_dioxide?.[idx] as number) : undefined,
      },
      scale
    );

    const timeStr = times[idx];
    hourlySlice.push({
      time: timeStr,
      hourLabel: timeStr.includes('T') ? timeStr.split('T')[1].slice(0, 5) : timeStr,
      pm2_5: round1(pm25),
      pm10: round1(pm10),
      nitrogen_dioxide: optionalRounded(no2),
      ozone: optionalRounded(o3),
      computedAqi: computed.aqiValue,
      category: computed.category,
    });
  }

  if (hourlySlice.length === 0) {
    throw new UpstreamDataError('invalid_response', 'Open-Meteo returned no usable particulate readings');
  }

  const first = hourlySlice[0];
  const cur = data.current;
  const pickCurrent = (live: number | null | undefined, series: Series): number | undefined =>
    optionalRounded(present(live) ? live : series?.[startIndex]);

  const currentPollutants: PollutantValues = {
    pm2_5: optionalRounded(cur?.pm2_5) ?? first.pm2_5,
    pm10: optionalRounded(cur?.pm10) ?? first.pm10,
    nitrogen_dioxide: pickCurrent(cur?.nitrogen_dioxide, hourly.nitrogen_dioxide),
    ozone: pickCurrent(cur?.ozone, hourly.ozone),
    carbon_monoxide: pickCurrent(cur?.carbon_monoxide, hourly.carbon_monoxide),
    sulphur_dioxide: pickCurrent(cur?.sulphur_dioxide, hourly.sulphur_dioxide),
  };
  const currentAqi = computeAqi(currentPollutants, scale);

  const windowResult = calculateCleanAirWindow(hourlySlice, 3);
  const aqiValues = hourlySlice.map((h) => h.computedAqi);

  const dailyForecast: DailyForecast[] = [
    {
      date: first.time.slice(0, 10),
      dayName: 'Next 24 hours',
      maxAqi: Math.max(...aqiValues),
      minAqi: Math.min(...aqiValues),
      avgPm25: Math.round(hourlySlice.reduce((sum, h) => sum + h.pm2_5, 0) / hourlySlice.length),
      dominantCategory: mostFrequentCategory(hourlySlice.map((h) => h.category)),
      recommendationSnippet: windowResult
        ? `Relatively better window expected around ${windowResult.displayRange}.`
        : 'No lower-pollution window could be determined from the available forecast.',
    },
  ];

  const unit = (key: string): string => data.current_units?.[key] || DEFAULT_UNIT;
  const observedAt =
    typeof cur?.time === 'string' && cur.time.includes('T') ? cur.time.split('T')[1].slice(0, 5) : undefined;

  return {
    location: { name: locationName, latitude, longitude },
    timestamp: now.toISOString(),
    dataSource: {
      provider: 'Open-Meteo Air Quality (Copernicus CAMS atmospheric model)',
      model: 'CAMS global atmospheric composition forecast',
      isDemoFallback: false,
      attributionUrl: 'https://open-meteo.com/en/docs/air-quality-api',
      retrievedAt: new Date(now.getTime() + utcOffsetSeconds * 1000).toISOString().slice(11, 16),
      observedAt,
      timezone: typeof data.timezone === 'string' ? data.timezone : undefined,
      pollutantUnits: {
        pm2_5: unit('pm2_5'),
        pm10: unit('pm10'),
        nitrogen_dioxide: unit('nitrogen_dioxide'),
        ozone: unit('ozone'),
        carbon_monoxide: unit('carbon_monoxide'),
        sulphur_dioxide: unit('sulphur_dioxide'),
      },
    },
    current: { pollutants: currentPollutants, aqi: currentAqi },
    hourly: hourlySlice,
    dailyForecast,
    cleanAirWindows: windowResult
      ? [
          {
            startHour: windowResult.startHour,
            endHour: windowResult.endHour,
            displayRange: windowResult.displayRange,
            avgPm25: windowResult.avgPm25,
            qualityLabel: windowResult.qualityLabel,
            bestFor: windowResult.bestFor,
            crossesMidnight: windowResult.crossesMidnight,
          },
        ]
      : [],
  };
}

/**
 * Fetches live air-quality data. Throws UpstreamDataError on any failure.
 */
export async function fetchAirQualityData(
  latitude: number,
  longitude: number,
  locationName: string,
  scale: AQIScaleType = 'US_EPA'
): Promise<AirQualityPayload> {
  const raw = await requestJson(buildUrl(latitude, longitude));
  return parseOpenMeteoResponse(raw, locationName, latitude, longitude, scale);
}
