// Household & User Profile Types for AEROVA

export type CookingArrangement = 'lpg_gas' | 'electric_induction' | 'traditional_stove' | 'open_kitchen';

export type CommuteMode = 'metro_train' | 'air_conditioned_car' | 'auto_rickshaw_two_wheeler' | 'bus' | 'walking_cycling';

export interface HouseholdMember {
  id: string;
  role: 'child' | 'infant' | 'pregnant' | 'elderly' | 'adult' | 'pet';
  name?: string;
  hasAsthmaOrRespiratory: boolean;
  hasCardiovascularCondition: boolean;
}

export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
  city?: string;
  country?: string;
}

export interface HouseholdProfile {
  hasCompletedOnboarding: boolean;
  householdName: string;
  members: HouseholdMember[];
  vulnerabilities: {
    hasChildren: boolean;
    hasElderly: boolean;
    hasRespiratorySensitive: boolean;
    hasCardiovascularSensitive: boolean;
  };
  homeEnvironment: {
    hasAirPurifier: boolean;
    purifierCount: number;
    purifierHePaCertified: boolean;
    cookingArrangement: CookingArrangement;
    hasKitchenExhaust: boolean;
    roomCount: number;
    estimatedFloorAreaSqFt: number;
  };
  commuteHabits: {
    primaryMode: CommuteMode;
    typicalDurationMinutes: number;
    morningCommuteTime: string; // e.g. "08:30"
    eveningCommuteTime: string; // e.g. "18:00"
  };
  preferences: {
    aqiScalePreference: 'US_EPA' | 'INDIAN_NAQI' | 'EUROPEAN_AQI';
    temperatureUnit: 'celsius' | 'fahrenheit';
    highPollutionAlertThreshold: number; // PM2.5 in µg/m³
    allowLocationAutoDetect: boolean;
  };
  savedLocations: SavedLocation[];
  activeLocation: SavedLocation;
}
