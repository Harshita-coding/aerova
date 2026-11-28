import { describe, it, expect } from 'vitest';
import { applyMissionToggle, EMPTY_STREAK, masteryTier, resetMissionsForNewDay, visibleStreak } from '../../src/lib/engine/missions';
import { DEFAULT_MISSIONS } from '../../src/lib/storage/localStorage';
import { localDateKey, daysBetweenKeys } from '../../src/lib/utils/date';

const day = (d: number, h = 10) => new Date(2026, 10, d, h, 0, 0);

describe('Clean Air Missions', () => {
  it('starts with no fake progress', () => {
    expect(EMPTY_STREAK).toEqual({ currentStreak: 0, lastActiveDate: '', totalXp: 0 });
    expect(DEFAULT_MISSIONS.every((m) => !m.completed)).toBe(true);
  });

  it('first completion starts a 1-day streak and awards XP', () => {
    const r = applyMissionToggle(DEFAULT_MISSIONS, 'mis-1', EMPTY_STREAK, day(10));
    expect(r.streak).toMatchObject({ currentStreak: 1, lastActiveDate: '2026-11-10', totalXp: 20 });
    expect(r.missions.find((m) => m.id === 'mis-1')?.completed).toBe(true);
  });

  it('a second mission on the same day does not extend the streak', () => {
    const a = applyMissionToggle(DEFAULT_MISSIONS, 'mis-1', EMPTY_STREAK, day(10));
    const b = applyMissionToggle(a.missions, 'mis-2', a.streak, day(10, 15));
    expect(b.streak.currentStreak).toBe(1);
    expect(b.streak.totalXp).toBe(50);
  });

  it('consecutive days extend the streak; a gap resets it to 1', () => {
    let s = applyMissionToggle(DEFAULT_MISSIONS, 'mis-1', EMPTY_STREAK, day(10)).streak;
    s = applyMissionToggle(DEFAULT_MISSIONS, 'mis-1', s, day(11)).streak;
    expect(s.currentStreak).toBe(2);
    s = applyMissionToggle(DEFAULT_MISSIONS, 'mis-1', s, day(14)).streak;
    expect(s.currentStreak).toBe(1);
  });

  it('un-ticking the only mission of the day reverts that day’s streak credit and XP', () => {
    const base = applyMissionToggle(DEFAULT_MISSIONS, 'mis-1', EMPTY_STREAK, day(10));
    const next = applyMissionToggle(DEFAULT_MISSIONS, 'mis-1', base.streak, day(11));
    expect(next.streak.currentStreak).toBe(2);
    const undone = applyMissionToggle(next.missions, 'mis-1', next.streak, day(11, 12));
    expect(undone.streak).toMatchObject({ currentStreak: 1, lastActiveDate: '2026-11-10', totalXp: 20 });
  });

  it('un-ticking one of several keeps the streak; XP never goes negative', () => {
    let r = applyMissionToggle(DEFAULT_MISSIONS, 'mis-1', EMPTY_STREAK, day(10));
    r = applyMissionToggle(r.missions, 'mis-2', r.streak, day(10, 11));
    r = applyMissionToggle(r.missions, 'mis-2', r.streak, day(10, 12));
    expect(r.streak.currentStreak).toBe(1);
    const neg = applyMissionToggle(
      DEFAULT_MISSIONS.map((m) => (m.id === 'mis-1' ? { ...m, completed: true, completedAt: day(10).toISOString() } : m)),
      'mis-1',
      { currentStreak: 1, lastActiveDate: '2026-11-10', totalXp: 5 },
      day(10, 12)
    );
    expect(neg.streak.totalXp).toBe(0);
  });

  it('ignores unknown mission ids', () => {
    const r = applyMissionToggle(DEFAULT_MISSIONS, 'nope', EMPTY_STREAK, day(10));
    expect(r.missions).toBe(DEFAULT_MISSIONS);
  });

  it('resets missions completed on earlier days', () => {
    const done = applyMissionToggle(DEFAULT_MISSIONS, 'mis-1', EMPTY_STREAK, day(10)).missions;
    expect(resetMissionsForNewDay(done, '2026-11-10').find((m) => m.id === 'mis-1')?.completed).toBe(true);
    expect(resetMissionsForNewDay(done, '2026-11-11').every((m) => !m.completed)).toBe(true);
  });

  it('shows a lapsed streak as 0 but keeps yesterday’s alive', () => {
    const s = { currentStreak: 4, lastActiveDate: '2026-11-10', totalXp: 80 };
    expect(visibleStreak(s, '2026-11-10')).toBe(4);
    expect(visibleStreak(s, '2026-11-11')).toBe(4);
    expect(visibleStreak(s, '2026-11-12')).toBe(0);
    expect(visibleStreak(EMPTY_STREAK, '2026-11-12')).toBe(0);
  });

  it('tiers are consistent with their XP thresholds', () => {
    expect(masteryTier(0)).toMatchObject({ title: 'Air Novice', nextTierXp: 200 });
    expect(masteryTier(200).title).toBe('Household Air Guardian');
    expect(masteryTier(400)).toMatchObject({ title: 'Atmospheric Strategist', nextTierXp: null });
  });
});

describe('local date helpers', () => {
  it('uses the local calendar day, not UTC', () => {
    expect(localDateKey(new Date(2026, 10, 28, 0, 30))).toBe('2026-11-28');
    expect(localDateKey(new Date(2026, 10, 28, 23, 59))).toBe('2026-11-28');
  });
  it('counts whole days across month boundaries and rejects malformed keys', () => {
    expect(daysBetweenKeys('2026-11-30', '2026-12-01')).toBe(1);
    expect(daysBetweenKeys('2026-11-28', '2026-11-28')).toBe(0);
    expect(daysBetweenKeys('bad', '2026-11-28')).toBeNaN();
  });
});
