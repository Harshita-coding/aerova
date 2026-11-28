// Type-Safe LocalStorage State Management for AEROVA
// Zero-friction, privacy-first: all personal profiles and mission states stay in the user's browser.

import {
  CommuteMode,
  CookingArrangement,
  HouseholdMember,
  HouseholdProfile,
  SavedLocation,
} from '@/types/household';
import { CleanAirMission } from '@/types/recommendations';
import { AQI_SCALES } from '@/types/airQuality';
import { EMPTY_STREAK, StreakData, resetMissionsForNewDay } from '@/lib/engine/missions';
import { localDateKey } from '@/lib/utils/date';
import {
  asBoolean,
  asEnum,
  asNumberInRange,
  finiteNumber,
  isRecord,
  sanitizeLine,
} from '@/lib/utils/sanitize';
import { MAX_ALERT_THRESHOLD, MIN_ALERT_THRESHOLD } from '@/lib/engine/thresholds';

export type { StreakData } from '@/lib/engine/missions';

const PROFILE_KEY = 'aerova_household_profile';
const MISSIONS_KEY = 'aerova_clean_air_missions';
const COMPLETED_ACTIONS_KEY = 'aerova_completed_actions';
const STREAK_KEY = 'aerova_streak_data';
const ALL_KEYS = [PROFILE_KEY, MISSIONS_KEY, COMPLETED_ACTIONS_KEY, STREAK_KEY];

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


// ---------------------------------------------------------------------------
// Validation of untrusted persisted data. localStorage can hold anything: data written by an
// older version, hand-edited values, or corruption. Everything read is checked and coerced
// to safe values before it reaches the UI or an API request.
// ---------------------------------------------------------------------------

const MEMBER_ROLES: readonly HouseholdMember['role'][] = ['child', 'infant', 'pregnant', 'elderly', 'adult', 'pet'];
const COOKING: readonly CookingArrangement[] = ['lpg_gas', 'electric_induction', 'traditional_stove', 'open_kitchen'];
const COMMUTES: readonly CommuteMode[] = ['metro_train', 'air_conditioned_car', 'auto_rickshaw_two_wheeler', 'bus', 'walking_cycling'];
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const MAX_MEMBERS = 12;
const MAX_LOCATIONS = 20;

function sanitizeLocation(raw: unknown): SavedLocation | null {
  if (!isRecord(raw)) return null;
  const latitude = finiteNumber(raw.latitude);
  const longitude = finiteNumber(raw.longitude);
  const name = sanitizeLine(raw.name, 80);
  const id = sanitizeLine(raw.id, 60);
  if (latitude === undefined || longitude === undefined || !name || !id) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  const city = sanitizeLine(raw.city, 60);
  const country = sanitizeLine(raw.country, 60);
  return {
    id,
    name,
    latitude,
    longitude,
    isDefault: asBoolean(raw.isDefault, false),
    ...(city ? { city } : {}),
    ...(country ? { country } : {}),
  };
}

function sanitizeMember(raw: unknown): HouseholdMember | null {
  if (!isRecord(raw)) return null;
  const id = sanitizeLine(raw.id, 40);
  if (!id) return null;
  const name = sanitizeLine(raw.name, 40);
  return {
    id,
    role: asEnum(raw.role, MEMBER_ROLES, 'adult'),
    ...(name ? { name } : {}),
    hasAsthmaOrRespiratory: asBoolean(raw.hasAsthmaOrRespiratory, false),
    hasCardiovascularCondition: asBoolean(raw.hasCardiovascularCondition, false),
  };
}

function sanitizeArray<T>(raw: unknown, limit: number, convert: (item: unknown) => T | null): T[] {
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const item of raw.slice(0, limit)) {
    const converted = convert(item);
    if (converted) out.push(converted);
  }
  return out;
}

export function sanitizeHouseholdProfile(raw: unknown): HouseholdProfile {
  const d = INITIAL_HOUSEHOLD_PROFILE;
  if (!isRecord(raw)) return d;

  const vuln = isRecord(raw.vulnerabilities) ? raw.vulnerabilities : {};
  const home = isRecord(raw.homeEnvironment) ? raw.homeEnvironment : {};
  const commute = isRecord(raw.commuteHabits) ? raw.commuteHabits : {};
  const prefs = isRecord(raw.preferences) ? raw.preferences : {};

  const members = sanitizeArray(raw.members, MAX_MEMBERS, sanitizeMember);
  const savedLocations = sanitizeArray(raw.savedLocations, MAX_LOCATIONS, sanitizeLocation);
  const locations = savedLocations.length > 0 ? savedLocations : d.savedLocations;

  const requestedActive = sanitizeLocation(raw.activeLocation);
  const activeLocation =
    locations.find((l) => l.id === requestedActive?.id) ?? requestedActive ?? locations[0] ?? d.activeLocation;

  const time = (value: unknown, fallback: string): string =>
    typeof value === 'string' && TIME_PATTERN.test(value) ? value : fallback;

  return {
    hasCompletedOnboarding: asBoolean(raw.hasCompletedOnboarding, false),
    householdName: sanitizeLine(raw.householdName, 60) || d.householdName,
    members: members.length > 0 ? members : d.members,
    vulnerabilities: {
      hasChildren: asBoolean(vuln.hasChildren, false),
      hasElderly: asBoolean(vuln.hasElderly, false),
      hasRespiratorySensitive: asBoolean(vuln.hasRespiratorySensitive, false),
      hasCardiovascularSensitive: asBoolean(vuln.hasCardiovascularSensitive, false),
    },
    homeEnvironment: {
      hasAirPurifier: asBoolean(home.hasAirPurifier, d.homeEnvironment.hasAirPurifier),
      purifierCount: Math.round(asNumberInRange(home.purifierCount, 0, 20, d.homeEnvironment.purifierCount)),
      purifierHePaCertified: asBoolean(home.purifierHePaCertified, d.homeEnvironment.purifierHePaCertified),
      cookingArrangement: asEnum(home.cookingArrangement, COOKING, d.homeEnvironment.cookingArrangement),
      hasKitchenExhaust: asBoolean(home.hasKitchenExhaust, d.homeEnvironment.hasKitchenExhaust),
      roomCount: Math.round(asNumberInRange(home.roomCount, 1, 30, d.homeEnvironment.roomCount)),
      estimatedFloorAreaSqFt: Math.round(
        asNumberInRange(home.estimatedFloorAreaSqFt, 100, 10000, d.homeEnvironment.estimatedFloorAreaSqFt)
      ),
    },
    commuteHabits: {
      primaryMode: asEnum(commute.primaryMode, COMMUTES, d.commuteHabits.primaryMode),
      typicalDurationMinutes: Math.round(
        asNumberInRange(commute.typicalDurationMinutes, 5, 180, d.commuteHabits.typicalDurationMinutes)
      ),
      morningCommuteTime: time(commute.morningCommuteTime, d.commuteHabits.morningCommuteTime),
      eveningCommuteTime: time(commute.eveningCommuteTime, d.commuteHabits.eveningCommuteTime),
    },
    preferences: {
      aqiScalePreference: asEnum(prefs.aqiScalePreference, AQI_SCALES, d.preferences.aqiScalePreference),
      temperatureUnit: asEnum(prefs.temperatureUnit, ['celsius', 'fahrenheit'] as const, d.preferences.temperatureUnit),
      highPollutionAlertThreshold: asNumberInRange(
        prefs.highPollutionAlertThreshold,
        MIN_ALERT_THRESHOLD,
        MAX_ALERT_THRESHOLD,
        d.preferences.highPollutionAlertThreshold
      ),
      allowLocationAutoDetect: asBoolean(prefs.allowLocationAutoDetect, false),
    },
    savedLocations: locations,
    activeLocation,
  };
}

export function sanitizeMissions(raw: unknown, today: string = localDateKey()): CleanAirMission[] {
  if (!Array.isArray(raw)) return DEFAULT_MISSIONS;
  // Titles/descriptions/XP always come from the built-in definitions; only progress is persisted.
  const stored = new Map<string, Record<string, unknown>>();
  for (const item of raw) {
    if (isRecord(item) && typeof item.id === 'string') stored.set(item.id, item);
  }
  const merged = DEFAULT_MISSIONS.map((mission) => {
    const saved = stored.get(mission.id);
    if (!saved || saved.completed !== true) return mission;
    const completedAt = typeof saved.completedAt === 'string' && !Number.isNaN(Date.parse(saved.completedAt))
      ? saved.completedAt
      : undefined;
    return completedAt ? { ...mission, completed: true, completedAt } : mission;
  });
  return resetMissionsForNewDay(merged, today);
}

export function sanitizeStreak(raw: unknown): StreakData {
  if (!isRecord(raw)) return EMPTY_STREAK;
  const lastActiveDate =
    typeof raw.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastActiveDate) ? raw.lastActiveDate : '';
  const previousRaw = isRecord(raw.previous) ? raw.previous : undefined;
  const previousDate =
    typeof previousRaw?.lastActiveDate === 'string' && /^(\d{4}-\d{2}-\d{2})?$/.test(previousRaw.lastActiveDate)
      ? previousRaw.lastActiveDate
      : undefined;
  return {
    currentStreak: Math.round(asNumberInRange(raw.currentStreak, 0, 3650, 0)),
    lastActiveDate,
    totalXp: Math.round(asNumberInRange(raw.totalXp, 0, 1_000_000, 0)),
    ...(previousRaw && previousDate !== undefined
      ? {
          previous: {
            currentStreak: Math.round(asNumberInRange(previousRaw.currentStreak, 0, 3650, 0)),
            lastActiveDate: previousDate,
          },
        }
      : {}),
  };
}

/** Completed-action ticks are per day: yesterday's ticks do not carry over. */
export function sanitizeCompletedActions(raw: unknown, today: string = localDateKey()): string[] {
  if (!isRecord(raw) || raw.date !== today || !Array.isArray(raw.ids)) return [];
  return raw.ids
    .filter((id): id is string => typeof id === 'string')
    .map((id) => sanitizeLine(id, 40))
    .filter(Boolean)
    .slice(0, 100);
}

// ---------------------------------------------------------------------------
// Browser I/O wrappers (no-ops during server rendering; all failures are non-fatal).
// ---------------------------------------------------------------------------

function readJson(key: string): unknown {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch (error) {
    console.error(`AEROVA: could not read "${key}" from local storage`, error);
    return undefined;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Storage can be full or disabled (private mode); the app keeps working in memory.
    console.error(`AEROVA: could not save "${key}" to local storage`, error);
  }
}

export function getStoredHouseholdProfile(): HouseholdProfile {
  return sanitizeHouseholdProfile(readJson(PROFILE_KEY));
}

export function saveStoredHouseholdProfile(profile: HouseholdProfile): void {
  writeJson(PROFILE_KEY, profile);
}

export function getStoredMissions(): CleanAirMission[] {
  return sanitizeMissions(readJson(MISSIONS_KEY));
}

export function saveStoredMissions(missions: CleanAirMission[]): void {
  writeJson(MISSIONS_KEY, missions);
}

export function getCompletedActionIds(): string[] {
  return sanitizeCompletedActions(readJson(COMPLETED_ACTIONS_KEY));
}

export function toggleCompletedActionId(actionId: string): string[] {
  const current = getCompletedActionIds();
  const updated = current.includes(actionId) ? current.filter((id) => id !== actionId) : [...current, actionId];
  writeJson(COMPLETED_ACTIONS_KEY, { date: localDateKey(), ids: updated });
  return updated;
}

export function getStoredStreak(): StreakData {
  return sanitizeStreak(readJson(STREAK_KEY));
}

export function saveStoredStreak(data: StreakData): void {
  writeJson(STREAK_KEY, data);
}

/** Removes only AEROVA's own keys (localStorage.clear() would also wipe unrelated data on this origin). */
export function clearAerovaStorage(): void {
  if (typeof window === 'undefined') return;
  for (const key of ALL_KEYS) {
    try {
      window.localStorage.removeItem(key);
    } catch (error) {
      console.error(`AEROVA: could not remove "${key}"`, error);
    }
  }
}
