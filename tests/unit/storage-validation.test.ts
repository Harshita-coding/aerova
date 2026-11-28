import { describe, it, expect } from 'vitest';
import {
  INITIAL_HOUSEHOLD_PROFILE,
  sanitizeCompletedActions,
  sanitizeHouseholdProfile,
  sanitizeMissions,
  sanitizeStreak,
} from '../../src/lib/storage/localStorage';

describe('persisted data validation', () => {
  it('falls back to defaults for non-objects and garbage', () => {
    for (const bad of [null, undefined, 42, 'x', [], true]) {
      expect(sanitizeHouseholdProfile(bad)).toEqual(INITIAL_HOUSEHOLD_PROFILE);
    }
  });

  it('fills in sections missing from an older schema instead of crashing later', () => {
    const p = sanitizeHouseholdProfile({ hasCompletedOnboarding: true, vulnerabilities: { hasChildren: true } });
    expect(p.hasCompletedOnboarding).toBe(true);
    expect(p.vulnerabilities).toEqual({ hasChildren: true, hasElderly: false, hasRespiratorySensitive: false, hasCardiovascularSensitive: false });
    expect(p.homeEnvironment).toEqual(INITIAL_HOUSEHOLD_PROFILE.homeEnvironment);
    expect(p.commuteHabits.primaryMode).toBe('metro_train');
  });

  it('coerces wrong types, bad enums and out-of-range numbers', () => {
    const p = sanitizeHouseholdProfile({
      vulnerabilities: { hasChildren: 'yes', hasElderly: 1 },
      homeEnvironment: { cookingArrangement: 'campfire', purifierCount: 9999, estimatedFloorAreaSqFt: -5 },
      commuteHabits: { primaryMode: 'teleport', typicalDurationMinutes: 'long', morningCommuteTime: '25:99' },
      preferences: { aqiScalePreference: 'MADE_UP', highPollutionAlertThreshold: 1 },
    });
    expect(p.vulnerabilities.hasChildren).toBe(false);
    expect(p.homeEnvironment.cookingArrangement).toBe('lpg_gas');
    expect(p.homeEnvironment.purifierCount).toBe(20);
    expect(p.homeEnvironment.estimatedFloorAreaSqFt).toBe(100);
    expect(p.commuteHabits.primaryMode).toBe('metro_train');
    expect(p.commuteHabits.typicalDurationMinutes).toBe(35);
    expect(p.commuteHabits.morningCommuteTime).toBe('08:30');
    expect(p.preferences.aqiScalePreference).toBe('US_EPA');
    expect(p.preferences.highPollutionAlertThreshold).toBe(35);
  });

  it('drops invalid locations, strips control characters and keeps a valid active location', () => {
    const p = sanitizeHouseholdProfile({
      savedLocations: [
        { id: 'a', name: 'Pune\n<b>', latitude: 18.5, longitude: 73.8, isDefault: false },
        { id: 'b', name: 'Nowhere', latitude: 999, longitude: 0 },
        { id: 'c', name: '', latitude: 1, longitude: 1 },
        'junk',
      ],
      activeLocation: { id: 'zzz', name: 'Gone', latitude: 5, longitude: 5 },
    });
    expect(p.savedLocations).toHaveLength(1);
    expect(p.savedLocations[0].name).toBe('Pune <b>');
    expect(p.activeLocation.latitude).toBe(5); // a valid but unsaved active location is kept
  });

  it('caps list sizes', () => {
    const many = Array.from({ length: 100 }, (_, i) => ({ id: `l${i}`, name: `L${i}`, latitude: 1, longitude: 1 }));
    expect(sanitizeHouseholdProfile({ savedLocations: many }).savedLocations).toHaveLength(20);
  });

  it('missions: only progress is trusted; stale completions reset; tampered text ignored', () => {
    const today = '2026-11-28';
    const m = sanitizeMissions(
      [
        { id: 'mis-1', completed: true, completedAt: new Date(2026, 10, 28, 9).toISOString(), xpPoints: 99999, title: '<script>' },
        { id: 'mis-2', completed: true, completedAt: new Date(2026, 10, 27, 9).toISOString() },
        { id: 'mis-3', completed: true, completedAt: 'not a date' },
      ],
      today
    );
    expect(m.find((x) => x.id === 'mis-1')).toMatchObject({ completed: true, xpPoints: 20, title: 'Mid-Day Window Check' });
    expect(m.find((x) => x.id === 'mis-2')?.completed).toBe(false);
    expect(m.find((x) => x.id === 'mis-3')?.completed).toBe(false);
    expect(sanitizeMissions('junk')).toEqual(sanitizeMissions(null));
  });

  it('streak: no fake default, bounded values', () => {
    expect(sanitizeStreak(undefined)).toEqual({ currentStreak: 0, lastActiveDate: '', totalXp: 0 });
    expect(sanitizeStreak({ currentStreak: -4, totalXp: 1e12, lastActiveDate: 'yesterday' })).toEqual({ currentStreak: 0, totalXp: 1_000_000, lastActiveDate: '' });
  });

  it('completed actions are per-day and ignore the legacy un-dated format', () => {
    expect(sanitizeCompletedActions({ date: '2026-11-28', ids: ['m-1', 5, 'qa-masking'] }, '2026-11-28')).toEqual(['m-1', 'qa-masking']);
    expect(sanitizeCompletedActions({ date: '2026-11-27', ids: ['m-1'] }, '2026-11-28')).toEqual([]);
    expect(sanitizeCompletedActions(['m-1', 'm-2'], '2026-11-28')).toEqual([]);
  });
});
