// Minimal, validated context that is sent to the model. Using narrow structural types means a
// full AirQualityPayload / HouseholdProfile is assignable, while the API route can build these
// from untrusted input without having to fabricate unrelated fields.

import { AQIScaleType } from '@/types/airQuality';
import { CommuteMode, CookingArrangement } from '@/types/household';

export interface CopilotMessage {
  role: 'user' | 'model';
  content: string;
}

export interface CopilotAirContext {
  location: { name: string };
  dataSource: { isDemoFallback: boolean; provider?: string; observedAt?: string; timezone?: string };
  current: {
    pollutants: { pm2_5: number; pm10: number; nitrogen_dioxide?: number; ozone?: number };
    aqi: { aqiValue: number; category: string; primaryPollutant: string; scaleUsed: AQIScaleType };
  };
  hourly: Array<{ hourLabel: string; pm2_5: number }>;
  cleanAirWindows: Array<{ startHour: string; endHour: string; displayRange?: string; avgPm25: number }>;
}

export interface CopilotProfileContext {
  vulnerabilities: {
    hasChildren: boolean;
    hasElderly: boolean;
    hasRespiratorySensitive: boolean;
    hasCardiovascularSensitive: boolean;
  };
  commuteHabits: { primaryMode: CommuteMode; typicalDurationMinutes: number };
  homeEnvironment: { hasAirPurifier: boolean; cookingArrangement: CookingArrangement; hasKitchenExhaust: boolean };
}
