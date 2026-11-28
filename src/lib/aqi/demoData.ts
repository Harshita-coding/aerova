// Sample (simulated) air-quality data.
//
// This is NOT a measurement. It exists only so the app can be explored when the live provider
// is unreachable, and it is always flagged `isDemoFallback: true` so the UI, the recommendation
// text and the AI assistant can say so. It is never used automatically: the user must opt in.
//
// The model is a simple winter-city diurnal curve:
//   05–09h  morning build-up     13–16h  afternoon dispersion     19–22h  evening peak
//
// The synthetic series is passed through the same parser as live Open-Meteo responses so the
// payload shape and all derived values (AQI, windows, units) are produced by the same code.

import { AirQualityPayload, AQIScaleType } from '@/types/airQuality';
import { parseOpenMeteoResponse } from './openMeteo';

export const SAMPLE_DATA_PROVIDER = 'AEROVA sample data (simulated, not real measurements)';

function diurnalFactor(hour: number): number {
  if (hour >= 5 && hour <= 9) return 1.35 + 0.1 * Math.sin(((hour - 5) / 4) * Math.PI);
  if (hour >= 13 && hour <= 16) return 0.55 + 0.05 * Math.sin(((hour - 13) / 3) * Math.PI);
  if (hour >= 19 && hour <= 22) return 1.25 + 0.08 * Math.cos(((hour - 19) / 3) * Math.PI);
  if (hour >= 0 && hour <= 4) return 1.05;
  return 0.85;
}

const pad = (n: number): string => String(n).padStart(2, '0');

export function generateRealisticDemoData(
  locationName: string = 'Sample location',
  latitude: number = 0,
  longitude: number = 0,
  scale: AQIScaleType = 'US_EPA',
  baseSeverity: 'high_smog' | 'moderate' = 'high_smog',
  now: Date = new Date()
): AirQualityPayload {
  const basePm25 = baseSeverity === 'high_smog' ? 185 : 75;
  const basePm10 = baseSeverity === 'high_smog' ? 290 : 120;

  const time: string[] = [];
  const pm2_5: number[] = [];
  const pm10: number[] = [];
  const nitrogen_dioxide: number[] = [];
  const ozone: number[] = [];
  const carbon_monoxide: number[] = [];
  const sulphur_dioxide: number[] = [];

  // 72 hours of local wall-clock timestamps starting at local midnight today.
  for (let i = 0; i < 72; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), i);
    const hour = d.getHours();
    const factor = diurnalFactor(hour) * (1 + 0.04 * Math.sin(i * 1.7));
    time.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:00`);
    pm2_5.push(Math.round(basePm25 * factor));
    pm10.push(Math.round(basePm10 * factor));
    nitrogen_dioxide.push(Math.round(65 * (hour >= 8 && hour <= 11 ? 1.4 : 0.85)));
    ozone.push(Math.round(35 * (hour >= 12 && hour <= 16 ? 1.6 : 0.6)));
    carbon_monoxide.push(1850);
    sulphur_dioxide.push(18);
  }

  const payload = parseOpenMeteoResponse(
    {
      utc_offset_seconds: -now.getTimezoneOffset() * 60,
      hourly: { time, pm2_5, pm10, nitrogen_dioxide, ozone, carbon_monoxide, sulphur_dioxide },
    },
    locationName,
    latitude,
    longitude,
    scale,
    now
  );

  return {
    ...payload,
    dataSource: {
      ...payload.dataSource,
      provider: SAMPLE_DATA_PROVIDER,
      model: 'Diurnal winter-smog simulation',
      isDemoFallback: true,
      observedAt: undefined,
      timezone: undefined,
    },
    dailyForecast: payload.dailyForecast.map((d) => ({
      ...d,
      recommendationSnippet: 'Simulated sample data. Not a forecast for this location.',
    })),
  };
}
