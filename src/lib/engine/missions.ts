// Clean Air Missions: daily reset, XP and streak logic (pure functions, no I/O).
//
// - A mission counts for the *local calendar day* on which it was completed.
// - The streak is the number of consecutive local days with at least one completed mission.
// - Un-ticking the only mission of the day undoes that day's streak credit and XP.

import { CleanAirMission } from '@/types/recommendations';
import { daysBetweenKeys, localDateKey } from '@/lib/utils/date';

export interface StreakData {
  currentStreak: number;
  /** Local date (YYYY-MM-DD) of the most recent day with a completed mission, or '' if none. */
  lastActiveDate: string;
  totalXp: number;
  /** State to restore if today's only completion is undone. */
  previous?: { currentStreak: number; lastActiveDate: string };
}

export const EMPTY_STREAK: StreakData = { currentStreak: 0, lastActiveDate: '', totalXp: 0 };

function completionDay(mission: CleanAirMission): string | null {
  if (!mission.completed || !mission.completedAt) return null;
  const when = new Date(mission.completedAt);
  return Number.isNaN(when.getTime()) ? null : localDateKey(when);
}

/** Missions completed on an earlier day become available again. */
export function resetMissionsForNewDay(missions: CleanAirMission[], today: string): CleanAirMission[] {
  return missions.map((m) => {
    if (!m.completed) return m;
    return completionDay(m) === today ? m : { ...m, completed: false, completedAt: undefined };
  });
}

/** The streak to show: it lapses to 0 if neither today nor yesterday had a completed mission. */
export function visibleStreak(streak: StreakData, today: string): number {
  if (!streak.lastActiveDate) return 0;
  const gap = daysBetweenKeys(streak.lastActiveDate, today);
  return gap === 0 || gap === 1 ? streak.currentStreak : 0;
}

export function applyMissionToggle(
  missions: CleanAirMission[],
  missionId: string,
  streak: StreakData,
  now: Date = new Date()
): { missions: CleanAirMission[]; streak: StreakData } {
  const target = missions.find((m) => m.id === missionId);
  if (!target) return { missions, streak };

  const today = localDateKey(now);
  const becomingComplete = !target.completed;

  const updatedMissions = missions.map((m) =>
    m.id === missionId
      ? { ...m, completed: becomingComplete, completedAt: becomingComplete ? now.toISOString() : undefined }
      : m
  );

  let next: StreakData = {
    ...streak,
    totalXp: Math.max(0, streak.totalXp + (becomingComplete ? target.xpPoints : -target.xpPoints)),
  };

  if (becomingComplete) {
    if (streak.lastActiveDate !== today) {
      const gap = streak.lastActiveDate ? daysBetweenKeys(streak.lastActiveDate, today) : NaN;
      next = {
        ...next,
        previous: { currentStreak: streak.currentStreak, lastActiveDate: streak.lastActiveDate },
        currentStreak: gap === 1 ? streak.currentStreak + 1 : 1,
        lastActiveDate: today,
      };
    }
  } else {
    const anyCompletedToday = updatedMissions.some((m) => completionDay(m) === today);
    if (!anyCompletedToday && streak.lastActiveDate === today) {
      const restored = streak.previous ?? { currentStreak: 0, lastActiveDate: '' };
      next = { totalXp: next.totalXp, currentStreak: restored.currentStreak, lastActiveDate: restored.lastActiveDate };
    }
  }

  return { missions: updatedMissions, streak: next };
}

export interface MasteryTier {
  title: string;
  color: string;
  /** XP at which the next tier starts, or null at the top tier. */
  nextTierXp: number | null;
}

export function masteryTier(totalXp: number): MasteryTier {
  if (totalXp >= 400) return { title: 'Atmospheric Strategist', color: 'text-purple-400', nextTierXp: null };
  if (totalXp >= 200) return { title: 'Household Air Guardian', color: 'text-emerald-400', nextTierXp: 400 };
  return { title: 'Air Novice', color: 'text-teal-400', nextTierXp: 200 };
}
