'use client';

import React from 'react';
import { 
  ShieldAlert, 
  Lock, 
  Wind, 
  AlertTriangle, 
  CheckCircle2, 
  Users, 
  Moon, 
  Sparkles,
  Info,
  ArrowRight
} from 'lucide-react';
import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';
import { evaluateSmogSurvivalPlan } from '@/lib/engine/smogSurvival';

interface SmogSurvivalModeProps {
  airData: AirQualityPayload;
  profile: HouseholdProfile;
  isManualOverride: boolean;
  onToggleManualOverride: () => void;
  onNavigateTab: (tab: string) => void;
}

export const SmogSurvivalMode: React.FC<SmogSurvivalModeProps> = ({
  airData,
  profile,
  isManualOverride,
  onToggleManualOverride,
  onNavigateTab,
}) => {
  const survivalPlan = evaluateSmogSurvivalPlan(airData, profile, isManualOverride);
  const [checkedDirectives, setCheckedDirectives] = React.useState<string[]>([]);

  const toggleDirective = (id: string) => {
    setCheckedDirectives((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* Alert Header Banner */}
      <div className={`p-6 rounded-2xl border ${
        survivalPlan.severityLevel === 'emergency_shield'
          ? 'bg-rose-950/60 border-rose-600/60 shadow-glow-rose'
          : 'bg-amber-950/50 border-amber-600/50 shadow-glow-amber'
      } relative overflow-hidden`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
              <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider bg-rose-900/90 text-rose-200 border border-rose-500/40">
                Signature Feature • Smog Shield
              </span>
              <span className="text-xs text-aerova-muted">
                {survivalPlan.triggerReason}
              </span>
            </div>

            <h1 className="text-2xl font-black text-aerova-cream tracking-tight">
              {survivalPlan.headline}
            </h1>
            <p className="text-xs sm:text-sm text-aerova-muted max-w-2xl leading-relaxed">
              Designed to preserve health, routine, and composure during severe urban winter pollution episodes.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleManualOverride}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                isManualOverride
                  ? 'bg-rose-600 text-white border-rose-500 shadow-glow-rose'
                  : 'bg-aerova-surface text-aerova-cream border-aerova-border hover:border-amber-500/40'
              }`}
            >
              {isManualOverride ? 'Manual Override: ON' : 'Toggle Manual Shield'}
            </button>
          </div>
        </div>

        {/* Calm Explanation Callout */}
        <div className="mt-5 p-4 rounded-xl bg-aerova-surface/70 border border-aerova-border/60 text-xs text-aerova-cream leading-relaxed space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-400 font-bold uppercase text-[10px] tracking-wider">
            <Info className="w-3.5 h-3.5" />
            <span>The Science (Why This Happens & Why Panic Is Unnecessary)</span>
          </div>
          <p className="text-aerova-muted">
            {survivalPlan.calmExplanation}
          </p>
        </div>
      </div>

      {/* Vital Directives (The 4 Shield Pillars) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
            Priority Action Directives
          </h2>
          <span className="text-xs text-aerova-muted">
            {checkedDirectives.length}/{survivalPlan.vitalDirectives.length} Implemented
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {survivalPlan.vitalDirectives.map((dir) => {
            const isChecked = checkedDirectives.includes(dir.id);
            return (
              <div
                key={dir.id}
                className={`aerova-card p-4 space-y-3 transition-all ${
                  isChecked ? 'opacity-70 bg-aerova-surface/40' : 'aerova-card-hover'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleDirective(dir.id)}
                    className={`w-5 h-5 rounded-md flex items-center justify-center mt-0.5 border transition-colors ${
                      isChecked
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : 'border-aerova-border hover:border-rose-500 text-transparent'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 fill-current" />
                  </button>
                  <div className="space-y-1">
                    <span className={`text-sm font-bold ${isChecked ? 'line-through text-aerova-muted' : 'text-aerova-cream'}`}>
                      {dir.title}
                    </span>
                    <p className="text-xs text-aerova-muted leading-relaxed">
                      {dir.description}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-aerova-border/40 text-[11px] text-aerova-muted space-y-0.5">
                  <div>
                    <strong className="text-rose-400 font-medium">Why it matters:</strong> {dir.why}
                  </div>
                  <div>
                    <strong className="text-amber-400 font-medium">Supporting data:</strong> {dir.supportingData}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Indoor Alternatives Table */}
      <div className="aerova-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
            Smart Activity Substitutions (Harm Reduction)
          </h2>
          <span className="text-xs text-emerald-400 font-semibold">
            Up to 85% Exposure Reduction
          </span>
        </div>

        <div className="divide-y divide-aerova-border/40">
          {survivalPlan.indoorAlternatives.map((alt, idx) => (
            <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="text-aerova-muted line-through">
                  Outdoor: {alt.outdoorActivity}
                </div>
                <div className="font-semibold text-aerova-cream flex items-center gap-1.5">
                  <span className="text-emerald-400">Adopt:</span>
                  <span>{alt.indoorAlternative}</span>
                </div>
              </div>

              <div className="px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-600/40 text-emerald-300 font-bold text-xs self-start sm:self-auto">
                -{alt.exposureReductionPercent}% Particulate Load
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Family Vulnerabilities Checklist */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
          Family Vulnerability Directives
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {survivalPlan.familyChecklist.map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-xl bg-aerova-surface border border-aerova-border space-y-1 text-xs">
              <div className="flex items-center gap-2 font-bold text-aerova-cream">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                <span>{item.targetGroup}</span>
              </div>
              <p className="text-aerova-muted leading-relaxed">
                {item.advice}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Night Preparation Checklist */}
      <div className="aerova-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Moon className="w-4 h-4 text-purple-400" />
          <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
            Nighttime Respiratory Recovery Checklist
          </h2>
        </div>
        <p className="text-xs text-aerova-muted">
          Your body repairs airway inflammation during sleep. Preparing your bedroom prevents nocturnal coughing and morning asthma flares.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-aerova-cream">
          {survivalPlan.nighttimePrep.map((prep, idx) => (
            <div key={idx} className="flex items-start gap-2 p-2.5 rounded-lg bg-aerova-surface border border-aerova-border/60">
              <span className="w-4 h-4 rounded-full bg-purple-950 text-purple-300 border border-purple-500/40 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span className="text-aerova-muted leading-relaxed">{prep}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
