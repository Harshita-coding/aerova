'use client';

import React from 'react';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Sun, 
  Moon, 
  Coffee, 
  Flame, 
  Wind, 
  Activity, 
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';
import { generateDailyRecommendations } from '@/lib/engine/recommendationEngine';
import { TimeOfDay } from '@/types/recommendations';

interface DailyPlannerProps {
  airData: AirQualityPayload;
  profile: HouseholdProfile;
  completedActionIds: string[];
  onToggleAction: (actionId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const DailyPlanner: React.FC<DailyPlannerProps> = ({
  airData,
  profile,
  completedActionIds,
  onToggleAction,
  onNavigateTab,
}) => {
  const recSummary = generateDailyRecommendations(airData, profile);
  const [selectedPeriod, setSelectedPeriod] = React.useState<TimeOfDay>('morning');

  const periodIcons: Record<TimeOfDay, React.ReactNode> = {
    morning: <Coffee className="w-4 h-4 text-amber-400" />,
    afternoon: <Sun className="w-4 h-4 text-emerald-400" />,
    evening: <Flame className="w-4 h-4 text-orange-400" />,
    night: <Moon className="w-4 h-4 text-purple-400" />,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl aerova-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-aerova-cream">Smart Daily Planner</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-semibold">
              4-Phase Air Schedule
            </span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Organizes your routines into morning, afternoon, evening, and night to bypass atmospheric smog peaks.
          </p>
        </div>

        <button
          onClick={() => onNavigateTab('simulator')}
          className="px-3.5 py-1.5 rounded-xl bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-xs font-semibold text-emerald-300 flex items-center gap-1.5 transition-colors self-start sm:self-auto"
        >
          <span>Simulate Custom Workout Hour</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Period Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {recSummary.dailyBlocks.map((block) => {
          const isSelected = selectedPeriod === block.period;
          const actionsInBlock = block.actions;
          const completedCount = actionsInBlock.filter((a) => completedActionIds.includes(a.id)).length;

          return (
            <button
              key={block.period}
              onClick={() => setSelectedPeriod(block.period)}
              className={`p-3.5 rounded-xl text-left border transition-all ${
                isSelected
                  ? 'bg-aerova-card border-emerald-500 shadow-glow-emerald'
                  : 'bg-aerova-surface border-aerova-border hover:border-emerald-500/30'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="p-1.5 rounded-lg bg-aerova-bg">
                  {periodIcons[block.period]}
                </span>
                <span className="text-[10px] text-aerova-muted font-mono">{block.timeRange}</span>
              </div>
              <div className="text-xs font-bold text-aerova-cream">{block.label}</div>
              <div className="flex items-center justify-between mt-2 text-[10px] text-aerova-muted">
                <span>{block.expectedAqiCategory}</span>
                <span className="text-emerald-400 font-semibold">
                  {completedCount}/{actionsInBlock.length}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Phase Details */}
      {(() => {
        const activeBlock = recSummary.dailyBlocks.find((b) => b.period === selectedPeriod)!;
        return (
          <div className="aerova-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-aerova-border/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-aerova-surface border border-aerova-border flex items-center justify-center">
                  {periodIcons[activeBlock.period]}
                </div>
                <div>
                  <h2 className="text-base font-bold text-aerova-cream">
                    {activeBlock.label} ({activeBlock.timeRange})
                  </h2>
                  <p className="text-xs text-aerova-muted">
                    Expected Ambient Particulate: ~{activeBlock.expectedPm25} µg/m³ PM2.5
                  </p>
                </div>
              </div>

              <span className="text-xs px-2.5 py-1 rounded-full bg-aerova-surface border border-aerova-border text-aerova-cream font-medium self-start sm:self-auto">
                {activeBlock.expectedAqiCategory}
              </span>
            </div>

            <p className="text-xs text-aerova-muted italic bg-aerova-surface/40 p-3 rounded-xl border border-aerova-border/40">
              "{activeBlock.summary}"
            </p>

            {/* Actions in this phase */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-semibold text-aerova-cream uppercase tracking-wider">
                Phase Action Directives
              </h3>

              {activeBlock.actions.map((act) => {
                const isDone = completedActionIds.includes(act.id);
                return (
                  <div
                    key={act.id}
                    className={`p-4 rounded-xl border transition-all ${
                      isDone
                        ? 'bg-aerova-surface/30 border-aerova-border/30 opacity-70'
                        : 'bg-aerova-surface border-aerova-border hover:border-emerald-500/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => onToggleAction(act.id)}
                          className={`w-5 h-5 rounded-md flex items-center justify-center mt-0.5 border transition-colors ${
                            isDone
                              ? 'bg-emerald-600 border-emerald-500 text-white'
                              : 'border-aerova-border hover:border-emerald-500 text-transparent'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 fill-current" />
                        </button>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-bold ${isDone ? 'line-through text-aerova-muted' : 'text-aerova-cream'}`}>
                              {act.title}
                            </span>
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-aerova-bg border border-aerova-border text-aerova-muted font-mono">
                              {act.category}
                            </span>
                          </div>
                          <p className="text-xs text-aerova-muted mt-1 leading-relaxed">
                            {act.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-aerova-border/30 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-aerova-muted">
                      <div>
                        <strong className="text-emerald-400 font-medium">Underlying Cause: </strong>
                        {act.why}
                      </div>
                      <div>
                        <strong className="text-teal-400 font-medium">Reconsider Trigger: </strong>
                        {act.reconsiderCondition}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
