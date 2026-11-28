'use client';

import React from 'react';
import { Award, Flame, Sparkles, Info } from 'lucide-react';
import { CleanAirMission } from '@/types/recommendations';
import { saveStoredMissions, saveStoredStreak } from '@/lib/storage/localStorage';
import { StreakData, applyMissionToggle, masteryTier, visibleStreak } from '@/lib/engine/missions';
import { localDateKey } from '@/lib/utils/date';
import { ActionCheckbox } from '@/components/ui/ActionCheckbox';

interface CleanAirMissionsProps {
  missions: CleanAirMission[];
  streakData: StreakData;
  onUpdateMissions: (updated: CleanAirMission[]) => void;
  onUpdateStreak: (updated: StreakData) => void;
}

export const CleanAirMissions: React.FC<CleanAirMissionsProps> = ({ missions, streakData, onUpdateMissions, onUpdateStreak }) => {
  const completedCount = missions.filter((m) => m.completed).length;
  const tier = masteryTier(streakData.totalXp);
  const streakDays = visibleStreak(streakData, localDateKey());

  // All state changes (completion, XP, streak) are computed by one pure function, then saved once.
  const toggleMission = (id: string) => {
    const next = applyMissionToggle(missions, id, streakData);
    onUpdateMissions(next.missions);
    onUpdateStreak(next.streak);
    saveStoredMissions(next.missions);
    saveStoredStreak(next.streak);
  };

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl aerova-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-aerova-cream">Clean Air Habit Missions</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-semibold">Daily Routines</span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Build consistent daily habits. Missions reset each day, and your streak counts consecutive days with at least one completed mission.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-aerova-surface border border-aerova-border flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <div>
              <span className="text-xs text-aerova-muted block">Streak</span>
              <span className="text-sm font-bold text-aerova-cream">{streakDays} {streakDays === 1 ? 'Day' : 'Days'}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-aerova-surface border border-aerova-border flex items-center gap-2.5">
            <Award className="w-5 h-5 text-emerald-400" aria-hidden="true" />
            <div>
              <span className="text-xs text-aerova-muted block">Total XP</span>
              <span className="text-sm font-bold text-emerald-300 font-mono">{streakData.totalXp} XP</span>
            </div>
          </div>
        </div>
      </div>

      <div className="aerova-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs text-aerova-muted uppercase tracking-wider block">Current Mastery Tier</span>
            <div className={`text-lg font-black ${tier.color} flex items-center gap-2`}>
              <span>{tier.title}</span>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            {tier.nextTierXp !== null && (
              <span className="text-[11px] text-aerova-muted">{tier.nextTierXp - streakData.totalXp} XP to the next tier</span>
            )}
          </div>
          <span className="text-xs text-aerova-muted">
            {completedCount} of {missions.length} Missions Completed Today
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Missions completed today"
          aria-valuemin={0}
          aria-valuemax={missions.length}
          aria-valuenow={completedCount}
          className="w-full bg-aerova-surface h-3 rounded-full overflow-hidden border border-aerova-border p-0.5"
        >
          <div
            style={{ width: `${Math.min(100, (completedCount / missions.length) * 100)}%` }}
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
          />
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">Today&apos;s Active Missions</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {missions.map((m) => (
            <div
              key={m.id}
              className={`aerova-card p-4 flex items-start justify-between gap-3 transition-all ${
                m.completed ? 'bg-aerova-surface/30 opacity-70' : 'aerova-card-hover'
              }`}
            >
              <div className="flex items-start gap-3">
                <ActionCheckbox checked={m.completed} onToggle={() => toggleMission(m.id)} label={`${m.title}: mark as done`} />
                <div className="space-y-1">
                  <span className={`text-sm font-bold ${m.completed ? 'line-through text-aerova-muted' : 'text-aerova-cream'}`}>{m.title}</span>
                  <p className="text-xs text-aerova-muted leading-relaxed">{m.description}</p>
                </div>
              </div>

              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30 shrink-0">
                +{m.xpPoints} XP
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-aerova-surface border border-aerova-border flex items-start gap-3 text-xs text-aerova-muted">
        <Info className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <strong className="text-aerova-cream">Pragmatic Routine Commitment: </strong>
          Missions are small, achievable daily habits. AEROVA does not claim they eliminate pollution exposure, and XP and streaks are a motivation aid, not a health measurement.
        </div>
      </div>
    </div>
  );
};
