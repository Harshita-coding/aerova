// Air Quality Domain Types for AEROVA

export type AQIScaleType = 'US_EPA' | 'EUROPEAN_AQI' | 'INDIAN_NAQI';

export interface PollutantValues {
  pm2_5: number;       // µg/m³
  pm10: number;        // µg/m³
  nitrogen_dioxide: number; // µg/m³
  ozone: number;       // µg/m³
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
  nitrogen_dioxide: number;
  ozone: number;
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
    country: string;
    latitude: number;
    longitude: number;
  };
  timestamp: string;
  dataSource: {
    provider: string;
    model: string;
    isDemoFallback: boolean;
    attributionUrl: string;
    retrievedAt: string;
    observedAt?: string;
    pollutantUnits?: Record<string, string>;
  };
  current: {
    pollutants: PollutantValues;
    aqi: AQIStatus;
    temperature?: number;
    relativeHumidity?: number;
    windSpeed?: number;
  };
  hourly: HourlyAirData[];
  dailyForecast: DailyForecast[];
  cleanAirWindows: Array<{
    startHour: string;
    endHour: string;
    displayRange?: string;
    avgPm25: number;
    qualityLabel: string;
    bestFor: string;
    crossesMidnight?: boolean;
  }>;
}
