'use client';

import React, { useState } from 'react';
import { 
  Award, 
  Flame, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles, 
  TrendingUp,
  Info
} from 'lucide-react';
import { CleanAirMission } from '@/types/recommendations';
import { StreakData, saveStoredMissions, saveStoredStreak } from '@/lib/storage/localStorage';

interface CleanAirMissionsProps {
  missions: CleanAirMission[];
  streakData: StreakData;
  onUpdateMissions: (updated: CleanAirMission[]) => void;
  onUpdateStreak: (updated: StreakData) => void;
}

export const CleanAirMissions: React.FC<CleanAirMissionsProps> = ({
  missions,
  streakData,
  onUpdateMissions,
  onUpdateStreak,
}) => {
  const completedCount = missions.filter((m) => m.completed).length;
  const totalXp = streakData.totalXp;

  // Compute Badge Level
  let levelTitle = 'Air Novice';
  let levelColor = 'text-teal-400';
  let nextLevelXp = 250;

  if (totalXp >= 400) {
    levelTitle = 'Atmospheric Strategist';
    levelColor = 'text-purple-400';
    nextLevelXp = 600;
  } else if (totalXp >= 200) {
    levelTitle = 'Household Air Guardian';
    levelColor = 'text-emerald-400';
    nextLevelXp = 400;
  }

  const toggleMission = (id: string) => {
    const updated = missions.map((m) => {
      if (m.id === id) {
        const isNowCompleted = !m.completed;
        // Update XP
        const xpDelta = isNowCompleted ? m.xpPoints : -m.xpPoints;
        const newStreak = {
          ...streakData,
          totalXp: Math.max(0, streakData.totalXp + xpDelta),
        };
        onUpdateStreak(newStreak);
        saveStoredStreak(newStreak);

        return {
          ...m,
          completed: isNowCompleted,
          completedAt: isNowCompleted ? new Date().toISOString() : undefined,
        };
      }
      return m;
    });

    onUpdateMissions(updated);
    saveStoredMissions(updated);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl aerova-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-aerova-cream">Clean Air Habit Missions</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-semibold">
              Daily Routines
            </span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Build consistent daily defense habits. Small actions compound into substantial lung exposure reductions over the winter smog season.
          </p>
        </div>

        {/* Streak & XP Widget */}
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-aerova-surface border border-aerova-border flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-amber-400 animate-pulse" />
            <div>
              <span className="text-xs text-aerova-muted block">Streak</span>
              <span className="text-sm font-bold text-aerova-cream">{streakData.currentStreak} Days</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-aerova-surface border border-aerova-border flex items-center gap-2.5">
            <Award className="w-5 h-5 text-emerald-400" />
            <div>
              <span className="text-xs text-aerova-muted block">Total XP</span>
              <span className="text-sm font-bold text-emerald-300 font-mono">{streakData.totalXp} XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress & Badge Level Card */}
      <div className="aerova-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs text-aerova-muted uppercase tracking-wider block">Current Mastery Tier</span>
            <div className={`text-lg font-black ${levelColor} flex items-center gap-2`}>
              <span>{levelTitle}</span>
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <span className="text-xs text-aerova-muted">
            {completedCount} of {missions.length} Missions Completed Today
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-aerova-surface h-3 rounded-full overflow-hidden border border-aerova-border p-0.5">
          <div
            style={{ width: `${Math.min(100, (completedCount / missions.length) * 100)}%` }}
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
          />
        </div>
      </div>

      {/* Missions Checklist */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
          Today's Active Missions
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {missions.map((m) => (
            <div
              key={m.id}
              onClick={() => toggleMission(m.id)}
              className={`aerova-card p-4 flex items-start justify-between gap-3 cursor-pointer transition-all ${
                m.completed ? 'bg-aerova-surface/30 opacity-70' : 'aerova-card-hover'
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  className={`w-5 h-5 rounded-md flex items-center justify-center mt-0.5 border transition-colors ${
                    m.completed
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'border-aerova-border text-transparent'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 fill-current" />
                </button>
                <div className="space-y-1">
                  <span className={`text-sm font-bold ${m.completed ? 'line-through text-aerova-muted' : 'text-aerova-cream'}`}>
                    {m.title}
                  </span>
                  <p className="text-xs text-aerova-muted leading-relaxed">
                    {m.description}
                  </p>
                </div>
              </div>

              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30 shrink-0">
                +{m.xpPoints} XP
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Honest Scientific Note */}
      <div className="p-3.5 rounded-xl bg-aerova-surface border border-aerova-border flex items-start gap-3 text-xs text-aerova-muted">
        <Info className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
        <div>
          <strong className="text-aerova-cream">Pragmatic Routine Commitment: </strong>
          Missions are designed around achievable daily lifestyle adjustments. AEROVA avoids hyperbolic claims like "eliminating all pollution"—our focus is consistent, measurable personal exposure reduction.
        </div>
      </div>
    </div>
  );
};
