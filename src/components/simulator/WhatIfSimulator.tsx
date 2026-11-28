'use client';

import React, { useId, useMemo, useState } from 'react';
import { Info, Sparkles, TrendingUp } from 'lucide-react';
import { HourlyAirData } from '@/types/airQuality';
import { INTENSITY_MULTIPLIER, SIMULATOR_DISCLAIMER, simulateExposureComparison } from '@/lib/engine/simulator';
import { WhatIfScenario } from '@/types/recommendations';

interface WhatIfSimulatorProps {
  hourlyData: HourlyAirData[];
}

const hourOf = (h: HourlyAirData): number => parseInt(h.hourLabel.split(':')[0], 10);

const ACTIVITY_NAMES: Record<WhatIfScenario['intensity'], string> = {
  strenuous: 'Outdoor Run / Cardio',
  moderate: 'Brisk Walk / Commute',
  light: 'Gentle Walk / Grocery Errand',
};

const SELECT_CLASS =
  'w-full bg-aerova-surface border border-aerova-border rounded-lg p-2.5 text-aerova-cream focus:outline-none focus:border-emerald-500';

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({ hourlyData }) => {
  const ids = { intensity: useId(), duration: useId(), planned: useId(), alternative: useId(), mask: useId() };

  // Hour choices come from the forecast itself, labelled with the day when they fall tomorrow.
  const hourOptions = useMemo(() => {
    const firstDate = hourlyData[0]?.time.slice(0, 10);
    return hourlyData.map((h) => ({
      hour: hourOf(h),
      label: `${h.hourLabel}${h.time.slice(0, 10) !== firstDate ? ' (tomorrow)' : ''} — ${h.pm2_5} µg/m³`,
    }));
  }, [hourlyData]);

  // Sensible, data-driven defaults: plan the activity for the worst forecast hour, compare with the best.
  const [scenario, setScenario] = useState<WhatIfScenario>(() => {
    const worst = hourlyData.reduce((a, b) => (b.pm2_5 > a.pm2_5 ? b : a), hourlyData[0]);
    const best = hourlyData.reduce((a, b) => (b.pm2_5 < a.pm2_5 ? b : a), hourlyData[0]);
    return {
      activityName: ACTIVITY_NAMES.strenuous,
      intensity: 'strenuous',
      durationMinutes: 45,
      plannedHour: worst ? hourOf(worst) : 7,
      alternativeHour: best ? hourOf(best) : 14,
      withN95Mask: true,
    };
  });

  const result = useMemo(() => simulateExposureComparison(scenario, hourlyData), [scenario, hourlyData]);
  const update = (patch: Partial<WhatIfScenario>) => setScenario((s) => ({ ...s, ...patch }));
  const isIncrease = result !== null && result.changePercentage > 0;

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl aerova-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-aerova-cream">What-If Activity Simulator</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-semibold">Exposure Model</span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Compare alternative timing and masking scenarios using the hourly PM2.5 forecast to see how relative exposure could change.
          </p>
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-aerova-surface border border-aerova-border flex items-start gap-3 text-xs text-aerova-muted">
        <Info className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <strong className="text-aerova-cream">Comparative Modeling Disclaimer: </strong>
          {SIMULATOR_DISCLAIMER}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 aerova-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">Configure Your Activity</h2>

          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor={ids.intensity} className="block text-aerova-muted mb-1 font-medium">Activity Type &amp; Intensity</label>
              <select
                id={ids.intensity}
                value={scenario.intensity}
                onChange={(e) => {
                  const intensity = e.target.value as WhatIfScenario['intensity'];
                  update({ intensity, activityName: ACTIVITY_NAMES[intensity] });
                }}
                className={SELECT_CLASS}
              >
                <option value="light">Light Exertion (Walking, Market, Errand) — {INTENSITY_MULTIPLIER.light}x breathing rate</option>
                <option value="moderate">Moderate Exertion (Brisk Walk, Cycling) — {INTENSITY_MULTIPLIER.moderate}x breathing rate</option>
                <option value="strenuous">Strenuous Cardio (Running, Football, HIIT) — {INTENSITY_MULTIPLIER.strenuous}x breathing rate</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-aerova-cream mb-1">
                <label htmlFor={ids.duration} className="text-aerova-muted">Duration</label>
                <span className="font-mono text-emerald-400 font-bold">{scenario.durationMinutes} Minutes</span>
              </div>
              <input
                id={ids.duration}
                type="range"
                min={15}
                max={120}
                step={15}
                value={scenario.durationMinutes}
                onChange={(e) => update({ durationMinutes: parseInt(e.target.value, 10) })}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor={ids.planned} className="block text-aerova-muted mb-1 font-medium">Original Planned Hour</label>
                <select id={ids.planned} value={scenario.plannedHour} onChange={(e) => update({ plannedHour: parseInt(e.target.value, 10) })} className={SELECT_CLASS}>
                  {hourOptions.map((o, i) => (
                    <option key={i} value={o.hour}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={ids.alternative} className="block text-aerova-muted mb-1 font-medium">Alternative Adjusted Hour</label>
                <select id={ids.alternative} value={scenario.alternativeHour} onChange={(e) => update({ alternativeHour: parseInt(e.target.value, 10) })} className={SELECT_CLASS}>
                  {hourOptions.map((o, i) => (
                    <option key={i} value={o.hour}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-aerova-surface border border-aerova-border flex items-center justify-between gap-3">
              <label htmlFor={ids.mask} className="cursor-pointer">
                <span className="font-semibold text-aerova-cream block">Wear a fitted N95 / FFP2 respirator in the alternative plan</span>
                <span className="text-[11px] text-aerova-muted">Modelled as removing 90 % of particles; the original plan stays unmasked.</span>
              </label>
              <input
                id={ids.mask}
                type="checkbox"
                checked={scenario.withN95Mask}
                onChange={(e) => update({ withN95Mask: e.target.checked })}
                className="w-4 h-4 rounded accent-emerald-500 cursor-pointer shrink-0"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 aerova-card p-5 space-y-4" aria-live="polite">
          <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">Comparative Exposure Load</h2>

          {result === null ? (
            <p className="p-3 rounded-xl bg-aerova-surface border border-aerova-border text-xs text-aerova-muted">
              The forecast does not include one of the selected hours, so no comparison can be made. AEROVA does not estimate missing values.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-600/30 space-y-1">
                  <span className="text-[11px] text-rose-300 font-semibold block">Original Plan ({String(result.plannedHour).padStart(2, '0')}:00)</span>
                  <div className="text-2xl font-black text-rose-400 font-mono">{result.plannedRelativeScore}</div>
                  <p className="text-[10px] text-aerova-muted">PM2.5: {result.plannedPm25} µg/m³ • Unmasked</p>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-600/40 space-y-1">
                  <span className="text-[11px] text-emerald-300 font-semibold block">Alternative Plan ({String(result.alternativeHour).padStart(2, '0')}:00)</span>
                  <div className="text-2xl font-black text-emerald-400 font-mono">{result.alternativeRelativeScore}</div>
                  <p className="text-[10px] text-aerova-muted">PM2.5: {result.alternativePm25} µg/m³ • {scenario.withN95Mask ? 'With N95' : 'Unmasked'}</p>
                </div>
              </div>

              <div className={`p-4 rounded-xl border flex items-center justify-between ${isIncrease ? 'bg-rose-950/50 border-rose-500/50' : 'bg-emerald-950/60 border-emerald-500/50'}`}>
                <div>
                  <span className="text-xs text-aerova-muted block">Estimated Relative Exposure Change</span>
                  <span className={`text-2xl font-black font-mono ${isIncrease ? 'text-rose-300' : 'text-emerald-300'}`}>
                    {isIncrease ? `+${result.changePercentage}% higher exposure` : `-${result.reductionPercentage}% exposure`}
                  </span>
                </div>
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isIncrease ? 'bg-rose-500/20' : 'bg-emerald-500/20'}`}>
                  {isIncrease ? <TrendingUp className="w-6 h-6 text-rose-400" aria-hidden="true" /> : <Sparkles className="w-6 h-6 text-emerald-400" aria-hidden="true" />}
                </div>
              </div>

              <div className="space-y-1.5 text-[11px] text-aerova-muted bg-aerova-surface p-3 rounded-xl border border-aerova-border">
                <span className="font-semibold text-aerova-cream block">Explicit Model Assumptions:</span>
                <ul className="space-y-1">
                  {result.assumptions.map((assumption, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-emerald-400" aria-hidden="true">•</span>
                      <span>{assumption}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
