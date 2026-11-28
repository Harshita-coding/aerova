// Air Quality Domain Types for AEROVA

export const AQI_SCALES = ['US_EPA', 'INDIAN_NAQI', 'EUROPEAN_AQI'] as const;

export type AQIScaleType = (typeof AQI_SCALES)[number];

export function isAqiScale(value: unknown): value is AQIScaleType {
  return typeof value === 'string' && (AQI_SCALES as readonly string[]).includes(value);
}

export interface PollutantValues {
  pm2_5: number;       // µg/m³
  pm10: number;        // µg/m³
  nitrogen_dioxide?: number; // µg/m³ (undefined when the provider did not report it)
  ozone?: number;       // µg/m³ (undefined when the provider did not report it)
  carbon_monoxide?: number; // µg/m³
  sulphur_dioxide?: number; // µg/m³
}

export type AQICategory = 
  | 'Good'
  | 'Fair'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export interface AQIStatus {
  aqiValue: number;
  category: AQICategory;
  color: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  scaleUsed: AQIScaleType;
  scaleDescription: string;
  primaryPollutant: string;
  healthSummary: string;
}

export interface HourlyAirData {
  time: string;           // ISO 8601
  hourLabel: string;      // "06:00", "14:00"
  pm2_5: number;
  pm10: number;
  nitrogen_dioxide?: number;
  ozone?: number;
  computedAqi: number;
  category: AQICategory;
  isCleanestWindow?: boolean;
}

export interface DailyForecast {
  date: string;
  dayName: string;
  maxAqi: number;
  minAqi: number;
  avgPm25: number;
  dominantCategory: AQICategory;
  recommendationSnippet: string;
}

export interface AirQualityPayload {
  location: {
    name: string;
    region?: string;
    country?: string;
    latitude: number;
    longitude: number;
  };
  timestamp: string;
  dataSource: {
    provider: string;
    model: string;
    isDemoFallback: boolean;
    attributionUrl: string;
    /** Wall-clock time (HH:MM) at the location when AEROVA fetched the data. */
    retrievedAt: string;
    /** Wall-clock time (HH:MM) at the location of the provider's latest reading. */
    observedAt?: string;
    /** IANA timezone of the location, as reported by the provider (e.g. Asia/Kolkata). */
    timezone?: string;
    pollutantUnits?: Record<string, string>;
  };
  current: {
    pollutants: PollutantValues;
    aqi: AQIStatus;
  };
  hourly: HourlyAirData[];
  dailyForecast: DailyForecast[];
  cleanAirWindows: Array<{
    startHour: string;
    endHour: string;
    displayRange: string;
    avgPm25: number;
    qualityLabel: string;
    bestFor: string;
    crossesMidnight?: boolean;
  }>;
}
