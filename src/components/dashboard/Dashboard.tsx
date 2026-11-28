'use client';

import React, { useMemo } from 'react';
import {
  ShieldAlert,
  Clock,
  Sparkles,
  ChevronRight,
  ArrowUpRight,
  AlertTriangle,
  Flame,
  Sun,
  Activity,
  Award,
} from 'lucide-react';
import { ActionCheckbox } from '@/components/ui/ActionCheckbox';
import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';
import { generateDailyRecommendations } from '@/lib/engine/recommendationEngine';
import { StreakData, visibleStreak } from '@/lib/engine/missions';
import { localDateKey } from '@/lib/utils/date';

interface DashboardProps {
  airData: AirQualityPayload;
  profile: HouseholdProfile;
  completedActionIds: string[];
  onToggleAction: (actionId: string) => void;
  onNavigateTab: (tab: string) => void;
  onOpenSmogSurvival: () => void;
  streakData: StreakData;
}

export const Dashboard: React.FC<DashboardProps> = ({
  airData,
  profile,
  completedActionIds,
  onToggleAction,
  onNavigateTab,
  onOpenSmogSurvival,
  streakData,
}) => {
  const recSummary = useMemo(() => generateDailyRecommendations(airData, profile), [airData, profile]);
  const streakDays = visibleStreak(streakData, localDateKey());
  const doneCount = recSummary.quickActions.filter((a) => completedActionIds.includes(a.id)).length;
  const strip = airData.hourly.slice(0, 12);
  const stripMax = Math.max(...strip.map((item) => item.pm2_5), 1);
  const currentAqi = airData.current.aqi;
  const currentPm25 = airData.current.pollutants.pm2_5;
  const cleanestWindow = airData.cleanAirWindows[0];

  return (
    <div className="space-y-6">
      {/* Top Welcome & Mode Banner */}
      <div className={`p-5 rounded-2xl border ${recSummary.primaryBanner.bgClass} ${recSummary.primaryBanner.borderClass} relative overflow-hidden shadow-lg`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                recSummary.primaryBanner.status === 'SHIELD_MODE'
                  ? 'bg-rose-950 border border-rose-500/50 text-rose-300'
                  : recSummary.primaryBanner.status === 'CAUTION'
                  ? 'bg-amber-950 border border-amber-500/50 text-amber-300'
                  : 'bg-emerald-950 border border-emerald-500/50 text-emerald-300'
              }`}>
                {recSummary.primaryBanner.badge}
              </span>
              <span className="text-xs text-aerova-muted">
                {airData.dataSource.observedAt ? `Observed ${airData.dataSource.observedAt}` : 'Latest hourly value'} • Fetched {airData.dataSource.retrievedAt}{airData.dataSource.timezone ? ` (${airData.dataSource.timezone} time)` : ''}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-aerova-cream tracking-tight">
              {recSummary.primaryBanner.headline}
            </h1>
            <p className="text-xs sm:text-sm text-aerova-muted max-w-2xl leading-relaxed">
              {recSummary.primaryBanner.subhead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {recSummary.primaryBanner.status === 'SHIELD_MODE' && (
              <button
                onClick={onOpenSmogSurvival}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-glow-rose transition-all"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Smog Survival Protocol</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('planner')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-aerova-card hover:bg-aerova-cardHover border border-aerova-border text-aerova-cream transition-all"
            >
              <span>View Full Daily Schedule</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Vulnerability Warnings Banner if Applicable */}
        {recSummary.vulnerabilityAlerts.length > 0 && (
          <div className="mt-4 pt-4 border-t border-aerova-border/50 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {recSummary.vulnerabilityAlerts.map((alert, idx) => (
              <div key={idx} className="flex items-start gap-2 text-[11px] text-amber-300/90 bg-amber-950/30 p-2 rounded-lg border border-amber-600/20">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                <span>{alert}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Grid: Live Metric Dial & 24h Clean Air Window */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Metric Dial Card */}
        <div className="aerova-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-aerova-muted uppercase tracking-wider">
              Current Air Quality
            </span>
            <span className="text-[11px] text-emerald-400 font-medium">
              {currentAqi.scaleUsed}
            </span>
          </div>

          <div className="flex items-baseline gap-3">
            <div className="text-5xl font-black text-aerova-cream tracking-tight">
              {currentAqi.aqiValue}
            </div>
            <div className="space-y-0.5">
              <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold border ${currentAqi.badgeBg} ${currentAqi.badgeBorder} ${currentAqi.badgeText}`}>
                {currentAqi.category}
              </span>
              <p className="text-[11px] text-aerova-muted font-medium">
                Primary: <span className="text-emerald-400 font-bold">{currentAqi.primaryPollutant}</span>
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-aerova-surface border border-aerova-border space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-aerova-muted">Fine Particles (PM2.5)</span>
              <span className="font-semibold text-aerova-cream">{currentPm25} µg/m³</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-aerova-muted">Coarse Dust (PM10)</span>
              <span className="font-semibold text-aerova-cream">{airData.current.pollutants.pm10} µg/m³</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-aerova-muted">Nitrogen Dioxide (NO₂)</span>
              <span className="font-semibold text-aerova-cream">
                {airData.current.pollutants.nitrogen_dioxide !== undefined ? `${airData.current.pollutants.nitrogen_dioxide} µg/m³` : 'Not reported'}
              </span>
            </div>
          </div>

          <p className="text-xs text-aerova-muted italic">
            &ldquo;{currentAqi.healthSummary}&rdquo;
          </p>

          <button
            onClick={() => onNavigateTab('explorer')}
            className="w-full py-2 text-xs font-medium text-center text-emerald-400 hover:text-emerald-300 border border-emerald-500/30 rounded-xl bg-emerald-950/20 hover:bg-emerald-950/40 transition-colors flex items-center justify-center gap-1.5"
          >
            <span>Open Air Quality Explorer</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Optimal Window & Trajectory Card */}
        <div className="aerova-card p-5 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-aerova-muted uppercase tracking-wider">
                Lower-Pollution Window (Next 12 Hours Shown)
              </span>
            </div>
            <button
              onClick={() => onNavigateTab('simulator')}
              className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>Test with Simulator</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          {/* Cleanest Window Spotlight Callout */}
          {cleanestWindow && (
            <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-600/30 flex items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <Sun className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-emerald-300">
                      Relatively Better Window: {cleanestWindow.displayRange || `${cleanestWindow.startHour} – ${cleanestWindow.endHour}`}
                    </span>
                    <span className="text-[10px] bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/40 text-emerald-300 font-semibold">
                      Lowest Relative PM2.5
                    </span>
                  </div>
                  <p className="text-xs text-aerova-muted mt-0.5">
                    {cleanestWindow.bestFor}
                  </p>
                </div>
              </div>
            </div>
          )}

          {!cleanestWindow && (
            <p className="p-3 rounded-xl bg-aerova-surface border border-aerova-border text-xs text-aerova-muted">
              No lower-pollution window could be determined from the available forecast.
            </p>
          )}

          {/* Hourly Spark Strip */}
          <div className="space-y-2">
            <div className="text-[11px] text-aerova-muted flex justify-between">
              <span>Hourly Particulate Curve</span>
              <span>Green bar = Lower-Pollution Window</span>
            </div>
            <div
              role="img"
              aria-label={`Hourly PM2.5 for the next ${strip.length} hours in micrograms per cubic metre: ${strip.map((h) => `${h.hourLabel} ${h.pm2_5}`).join(', ')}.${cleanestWindow ? ` Lower-pollution window ${cleanestWindow.displayRange}.` : ''}`}
              className="grid grid-cols-12 gap-1 h-20 items-end pt-2 bg-aerova-surface/50 p-2 rounded-xl border border-aerova-border"
            >
              {strip.map((h, i) => {
                const heightPct = Math.max(15, Math.round((h.pm2_5 / stripMax) * 100));
                return (
                  <div key={i} title={`${h.hourLabel}: ${h.pm2_5} µg/m³`} className="flex flex-col items-center gap-1 group relative h-full justify-end">
                    {/* Hover tooltip */}
                    <div aria-hidden="true" className="absolute -top-8 hidden group-hover:flex bg-black text-[10px] text-white px-1.5 py-0.5 rounded whitespace-nowrap z-20 pointer-events-none">
                      {h.hourLabel}: {h.pm2_5} µg/m³
                    </div>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t transition-all ${
                        h.isCleanestWindow
                          ? 'bg-emerald-400 shadow-glow-emerald'
                          : h.pm2_5 > 120
                          ? 'bg-rose-500/80'
                          : h.pm2_5 > 60
                          ? 'bg-amber-500/80'
                          : 'bg-teal-500/80'
                      }`}
                    />
                    <span className="text-[9px] text-aerova-muted font-mono">{h.hourLabel.split(':')[0]}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Household Context Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
            <div className="p-2 rounded-lg bg-aerova-surface border border-aerova-border">
              <span className="text-[10px] text-aerova-muted block">Household Mode</span>
              <span className="font-semibold text-aerova-cream">
                {profile.vulnerabilities.hasChildren ? 'Child Aware' : 'Standard'}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-aerova-surface border border-aerova-border">
              <span className="text-[10px] text-aerova-muted block">Air Purifier</span>
              <span className="font-semibold text-aerova-cream">
                {profile.homeEnvironment.hasAirPurifier ? 'Active in Home' : 'None Configured'}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-aerova-surface border border-aerova-border">
              <span className="text-[10px] text-aerova-muted block">Commute Setting</span>
              <span className="font-semibold text-aerova-cream capitalize truncate block">
                {profile.commuteHabits.primaryMode.replace(/_/g, ' ')}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-aerova-surface border border-aerova-border flex items-center justify-between">
              <div>
                <span className="text-[10px] text-aerova-muted block">Missions Streak</span>
                <span className="font-semibold text-emerald-400">{streakDays} {streakDays === 1 ? 'Day' : 'Days'}</span>
              </div>
              <Award className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Priority Daily Actions (The 4-Point Execution Shield) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-aerova-cream tracking-tight">
              Today&apos;s Key Actions
            </h2>
            <p className="text-xs text-aerova-muted">
              Direct, deterministic guidance tailored to current particulate levels and your household setup.
            </p>
          </div>
          <span className="text-xs text-aerova-muted">
            {doneCount}/{recSummary.quickActions.length} Completed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recSummary.quickActions.map((action) => {
            const isDone = completedActionIds.includes(action.id);
            return (
              <div
                key={action.id}
                className={`aerova-card p-4 space-y-3 transition-all ${
                  isDone ? 'opacity-70 bg-aerova-surface/40' : 'aerova-card-hover'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <ActionCheckbox checked={isDone} onToggle={() => onToggleAction(action.id)} label={`${action.title}: mark as done`} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold ${isDone ? 'line-through text-aerova-muted' : 'text-aerova-cream'}`}>
                          {action.title}
                        </span>
                        <span className={`text-[10px] uppercase font-bold px-1.5 py-0.2 rounded ${
                          action.priority === 'critical'
                            ? 'bg-rose-950 text-rose-300 border border-rose-500/40'
                            : action.priority === 'high'
                            ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                            : 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                        }`}>
                          {action.priority}
                        </span>
                      </div>
                      <p className="text-xs text-aerova-muted mt-1 leading-relaxed">
                        {action.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-aerova-border/40 grid grid-cols-1 gap-1 text-[11px]">
                  <div className="text-aerova-muted">
                    <strong className="text-emerald-400 font-medium">Why:</strong> {action.why}
                  </div>
                  <div className="text-aerova-muted">
                    <strong className="text-teal-400 font-medium">Reconsider when:</strong> {action.reconsiderCondition}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Launchpad to Modules */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
        <button
          onClick={() => onNavigateTab('indoor')}
          className="aerova-card p-3.5 text-left aerova-card-hover group"
        >
          <Flame className="w-4 h-4 text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
          <div className="text-xs font-bold text-aerova-cream">Indoor Guardian</div>
          <p className="text-[10px] text-aerova-muted">Cooking exhaust, purifier CADR & DIY box-fan</p>
        </button>

        <button
          onClick={() => onNavigateTab('simulator')}
          className="aerova-card p-3.5 text-left aerova-card-hover group"
        >
          <Activity className="w-4 h-4 text-teal-400 mb-2 group-hover:scale-110 transition-transform" />
          <div className="text-xs font-bold text-aerova-cream">What-If Simulator</div>
          <p className="text-[10px] text-aerova-muted">Compare workout times and mask exposure savings</p>
        </button>

        <button
          onClick={() => onNavigateTab('missions')}
          className="aerova-card p-3.5 text-left aerova-card-hover group"
        >
          <Award className="w-4 h-4 text-amber-400 mb-2 group-hover:scale-110 transition-transform" />
          <div className="text-xs font-bold text-aerova-cream">Clean Air Missions</div>
          <p className="text-[10px] text-aerova-muted">Daily habit challenges & household streak</p>
        </button>

        <button
          onClick={() => onNavigateTab('copilot')}
          className="aerova-card p-3.5 text-left aerova-card-hover group"
        >
          <Sparkles className="w-4 h-4 text-purple-400 mb-2 group-hover:scale-110 transition-transform" />
          <div className="text-xs font-bold text-aerova-cream">Ask AEROVA AI</div>
          <p className="text-[10px] text-aerova-muted">Grounded conversational assistant for scenarios</p>
        </button>
      </div>
    </div>
  );
};
