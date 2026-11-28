import { generateRealisticDemoData } from '../../src/lib/aqi/demoData';
import { computeAqi } from '../../src/lib/aqi/scales';
import { AirQualityPayload } from '../../src/types/airQuality';

/** A fixed local wall-clock instant, so results never depend on when the tests run. */
export function fixedNow(hour: number = 8): Date {
  return new Date(2026, 10, 28, hour, 0, 0);
}

/** Simulated payload at a fixed time (hour 8 = morning peak, PM2.5 well above 120). */
export function samplePayload(
  hour: number = 8,
  severity: 'high_smog' | 'moderate' = 'high_smog',
  name = 'Test City'
): AirQualityPayload {
  return generateRealisticDemoData(name, 28.6, 77.2, 'US_EPA', severity, fixedNow(hour));
}

/** Copy of a payload with the current PM2.5 (and its AQI) replaced. */
export function withCurrentPm25(payload: AirQualityPayload, pm25: number): AirQualityPayload {
  const copy: AirQualityPayload = JSON.parse(JSON.stringify(payload));
  copy.current.pollutants = { pm2_5: pm25, pm10: pm25 * 1.5 };
  copy.current.aqi = computeAqi(copy.current.pollutants, copy.current.aqi.scaleUsed);
  return copy;
}

export function liveLike(payload: AirQualityPayload): AirQualityPayload {
  const copy: AirQualityPayload = JSON.parse(JSON.stringify(payload));
  copy.dataSource.isDemoFallback = false;
  copy.dataSource.provider = 'Open-Meteo Air Quality (test)';
  return copy;
}
