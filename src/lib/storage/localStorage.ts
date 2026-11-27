// Type-Safe LocalStorage State Management for AEROVA
// Zero-friction, privacy-first: all personal profiles and mission states stay in the user's browser.

import { HouseholdProfile, SavedLocation } from '@/types/household';
import { CleanAirMission } from '@/types/recommendations';

const PROFILE_KEY = 'aerova_household_profile';
const MISSIONS_KEY = 'aerova_clean_air_missions';
const COMPLETED_ACTIONS_KEY = 'aerova_completed_actions';
const STREAK_KEY = 'aerova_streak_data';

export const DEFAULT_LOCATION: SavedLocation = {
  id: 'loc-delhi-cp',
  name: 'Connaught Place, New Delhi',
  latitude: 28.6304,
  longitude: 77.2177,
  isDefault: true,
  city: 'New Delhi',
  country: 'India',
};

export const INITIAL_HOUSEHOLD_PROFILE: HouseholdProfile = {
  hasCompletedOnboarding: false,
  householdName: 'My Family Home',
  members: [
    {
      id: 'mem-1',
      role: 'adult',
      name: 'Primary User',
      hasAsthmaOrRespiratory: false,
      hasCardiovascularCondition: false,
    },
  ],
  vulnerabilities: {
    hasChildren: false,
    hasElderly: false,
    hasRespiratorySensitive: false,
    hasCardiovascularSensitive: false,
  },
  homeEnvironment: {
    hasAirPurifier: true,
    purifierCount: 1,
    purifierHePaCertified: true,
    cookingArrangement: 'lpg_gas',
    hasKitchenExhaust: true,
    roomCount: 3,
    estimatedFloorAreaSqFt: 850,
  },
  commuteHabits: {
    primaryMode: 'metro_train',
    typicalDurationMinutes: 35,
    morningCommuteTime: '08:30',
    eveningCommuteTime: '18:15',
  },
  preferences: {
    aqiScalePreference: 'US_EPA',
    temperatureUnit: 'celsius',
    highPollutionAlertThreshold: 120,
    allowLocationAutoDetect: false,
  },
  savedLocations: [
    DEFAULT_LOCATION,
    {
      id: 'loc-south-delhi',
      name: 'Hauz Khas, New Delhi',
      latitude: 28.5494,
      longitude: 77.2001,
      isDefault: false,
      city: 'New Delhi',
      country: 'India',
    },
    {
      id: 'loc-mumbai-bkc',
      name: 'Bandra Kurla Complex, Mumbai',
      latitude: 19.0657,
      longitude: 72.8687,
      isDefault: false,
      city: 'Mumbai',
      country: 'India',
    },
    {
      id: 'loc-london',
      name: 'Central London',
      latitude: 51.5074,
      longitude: -0.1278,
      isDefault: false,
      city: 'London',
      country: 'United Kingdom',
    },
  ],
  activeLocation: DEFAULT_LOCATION,
};

export const DEFAULT_MISSIONS: CleanAirMission[] = [
  {
    id: 'mis-1',
    title: 'Mid-Day Window Check',
    description: 'Check today’s 24h forecast before scheduling outdoor chores.',
    category: 'awareness',
    xpPoints: 20,
    completed: false,
  },
  {
    id: 'mis-2',
    title: 'Pre-Ventilation Exhaust Protocol',
    description: 'Run kitchen exhaust 2 minutes prior to frying or high-heat cooking.',
    category: 'indoor',
    xpPoints: 30,
    completed: false,
  },
  {
    id: 'mis-3',
    title: 'Damp Mop Instead of Dry Sweep',
    description: 'Use a damp mop once today to trap fine floor dust without resuspension.',
    category: 'indoor',
    xpPoints: 25,
    completed: false,
  },
  {
    id: 'mis-4',
    title: 'Bedroom 45-Min Pre-Scrub',
    description: 'Run your bedroom air purifier on High before sleep with doors closed.',
    category: 'habit',
    xpPoints: 35,
    completed: false,
  },
  {
    id: 'mis-5',
    title: 'N95 Seal Inspection',
    description: 'Inspect the nose clip and elastic tension on your outdoor mask.',
    category: 'protection',
    xpPoints: 25,
    completed: false,
  },
];

export function getStoredHouseholdProfile(): HouseholdProfile {
  if (typeof window === 'undefined') return INITIAL_HOUSEHOLD_PROFILE;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return INITIAL_HOUSEHOLD_PROFILE;
    return { ...INITIAL_HOUSEHOLD_PROFILE, ...JSON.parse(raw) };
  } catch (e) {
    console.error('Error reading household profile from localStorage', e);
    return INITIAL_HOUSEHOLD_PROFILE;
  }
}

export function saveStoredHouseholdProfile(profile: HouseholdProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error('Error saving household profile to localStorage', e);
  }
}

export function getStoredMissions(): CleanAirMission[] {
  if (typeof window === 'undefined') return DEFAULT_MISSIONS;
  try {
    const raw = localStorage.getItem(MISSIONS_KEY);
    if (!raw) return DEFAULT_MISSIONS;
    return JSON.parse(raw);
  } catch (e) {
    return DEFAULT_MISSIONS;
  }
}

export function saveStoredMissions(missions: CleanAirMission[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(MISSIONS_KEY, JSON.stringify(missions));
  } catch (e) {
    console.error('Error saving missions to localStorage', e);
  }
}

export function getCompletedActionIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(COMPLETED_ACTIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function toggleCompletedActionId(actionId: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const current = getCompletedActionIds();
    const updated = current.includes(actionId)
      ? current.filter((id) => id !== actionId)
      : [...current, actionId];
    localStorage.setItem(COMPLETED_ACTIONS_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return [];
  }
}

export interface StreakData {
  currentStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
  totalXp: number;
}

export function getStoredStreak(): StreakData {
  const defaultStreak = { currentStreak: 3, lastActiveDate: new Date().toISOString().split('T')[0], totalXp: 145 };
  if (typeof window === 'undefined') return defaultStreak;
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    return raw ? JSON.parse(raw) : defaultStreak;
  } catch (e) {
    return defaultStreak;
  }
}

export function saveStoredStreak(data: StreakData): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify(data));
  } catch (e) {}
}
