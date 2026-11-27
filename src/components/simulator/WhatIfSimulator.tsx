'use client';

import React, { useState } from 'react';
import { 
  Activity, 
  Clock, 
  ShieldCheck, 
  Info, 
  ArrowRight, 
  Sparkles,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { HourlyAirData } from '@/types/airQuality';
import { simulateExposureComparison } from '@/lib/engine/simulator';
import { WhatIfScenario } from '@/types/recommendations';

interface WhatIfSimulatorProps {
  hourlyData: HourlyAirData[];
}

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({ hourlyData }) => {
  const [scenario, setScenario] = useState<WhatIfScenario>({
    activityName: 'Outdoor Run / Cardio',
    intensity: 'strenuous',
    durationMinutes: 45,
    plannedHour: 7,       // 07:00 AM (inversion peak)
    alternativeHour: 14,  // 02:00 PM (solar valley)
    withN95Mask: true,
  });

  const result = simulateExposureComparison(scenario, hourlyData);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl aerova-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-aerova-cream">What-If Activity Simulator</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-semibold">
              Exposure Model
            </span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Compare alternative timing and masking scenarios using hourly pollution forecast data to quantify potential exposure reductions.
          </p>
        </div>
      </div>

      {/* Assumptions & Medical Transparency Disclaimer */}
      <div className="p-3.5 rounded-xl bg-aerova-surface border border-aerova-border flex items-start gap-3 text-xs text-aerova-muted">
        <Info className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
        <div>
          <strong className="text-aerova-cream">Comparative Modeling Disclaimer: </strong>
          {result.disclaimer}
        </div>
      </div>

      {/* Simulation Controls & Output Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Controls */}
        <div className="lg:col-span-6 aerova-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
            Configure Your Activity
          </h2>

          <div className="space-y-3 text-xs">
            {/* Activity Type */}
            <div>
              <label className="block text-aerova-muted mb-1 font-medium">Activity Type & Intensity</label>
              <select
                value={scenario.intensity}
                onChange={(e) =>
                  setScenario({
                    ...scenario,
                    intensity: e.target.value as 'light' | 'moderate' | 'strenuous',
                    activityName:
                      e.target.value === 'strenuous'
                        ? 'Outdoor Run / Cardio'
                        : e.target.value === 'moderate'
                        ? 'Brisk Walk / Commute'
                        : 'Gentle Walk / Grocery Errand',
                  })
                }
                className="w-full bg-aerova-surface border border-aerova-border rounded-lg p-2.5 text-aerova-cream focus:outline-none focus:border-emerald-500"
              >
                <option value="light">Light Exertion (Walking, Market, Errand) — 1.0x Minute Ventilation</option>
                <option value="moderate">Moderate Exertion (Brisk Walk, Cycling) — 2.0x Minute Ventilation</option>
                <option value="strenuous">Strenuous Cardio (Running, Football, HIIT) — 4.2x Minute Ventilation</option>
              </select>
            </div>

            {/* Duration Slider */}
            <div>
              <div className="flex justify-between text-aerova-cream mb-1">
                <span className="text-aerova-muted">Duration</span>
                <span className="font-mono text-emerald-400 font-bold">{scenario.durationMinutes} Minutes</span>
              </div>
              <input
                type="range"
                min={15}
                max={120}
                step={15}
                value={scenario.durationMinutes}
                onChange={(e) => setScenario({ ...scenario, durationMinutes: parseInt(e.target.value) })}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            {/* Planned Time vs Alternative Time */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-aerova-muted mb-1 font-medium">Original Planned Hour</label>
                <select
                  value={scenario.plannedHour}
                  onChange={(e) => setScenario({ ...scenario, plannedHour: parseInt(e.target.value) })}
                  className="w-full bg-aerova-surface border border-aerova-border rounded-lg p-2 text-aerova-cream focus:outline-none focus:border-emerald-500"
                >
                  {Array.from({ length: 24 }).map((_, h) => (
                    <option key={h} value={h}>
                      {h.toString().padStart(2, '0')}:00 {h < 12 ? 'AM' : 'PM'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-aerova-muted mb-1 font-medium">Alternative Adjusted Hour</label>
                <select
                  value={scenario.alternativeHour}
                  onChange={(e) => setScenario({ ...scenario, alternativeHour: parseInt(e.target.value) })}
                  className="w-full bg-aerova-surface border border-aerova-border rounded-lg p-2 text-aerova-cream focus:outline-none focus:border-emerald-500"
                >
                  {Array.from({ length: 24 }).map((_, h) => (
                    <option key={h} value={h}>
                      {h.toString().padStart(2, '0')}:00 {h < 12 ? 'AM' : 'PM'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mask Toggle */}
            <div className="p-3 rounded-xl bg-aerova-surface border border-aerova-border flex items-center justify-between">
              <div>
                <span className="font-semibold text-aerova-cream block">Add Fitted N95 / FFP2 Respirator</span>
                <span className="text-[11px] text-aerova-muted">Models ~90% practical filtration reduction</span>
              </div>
              <input
                type="checkbox"
                checked={scenario.withN95Mask}
                onChange={(e) => setScenario({ ...scenario, withN95Mask: e.target.checked })}
                className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Comparative Exposure Visualizer */}
        <div className="lg:col-span-6 aerova-card p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
              Comparative Exposure Load
            </h2>

            {/* Before vs After Score Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-600/30 space-y-1">
                <span className="text-[11px] text-rose-300 font-semibold block">
                  Original Plan ({scenario.plannedHour}:00)
                </span>
                <div className="text-2xl font-black text-rose-400 font-mono">
                  {result.plannedRelativeScore}
                </div>
                <p className="text-[10px] text-aerova-muted">
                  PM2.5: {result.plannedPm25} µg/m³ • Unmasked
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-600/40 space-y-1">
                <span className="text-[11px] text-emerald-300 font-semibold block">
                  Optimized Plan ({scenario.alternativeHour}:00)
                </span>
                <div className="text-2xl font-black text-emerald-400 font-mono">
                  {result.alternativeRelativeScore}
                </div>
                <p className="text-[10px] text-aerova-muted">
                  PM2.5: {result.alternativePm25} µg/m³ • {scenario.withN95Mask ? 'With N95' : 'Unmasked'}
                </p>
              </div>
            </div>

            {/* Percentage Reduction Highlight */}
            <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/50 flex items-center justify-between">
              <div>
                <span className="text-xs text-aerova-muted block">Estimated Exposure Reduction</span>
                <span className="text-2xl font-black text-emerald-300 font-mono">
                  -{result.reductionPercentage}% Particulate Load
                </span>
              </div>
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-emerald-400" />
              </div>
            </div>

            {/* Assumptions List */}
            <div className="space-y-1.5 text-[11px] text-aerova-muted bg-aerova-surface p-3 rounded-xl border border-aerova-border">
              <span className="font-semibold text-aerova-cream block">Explicit Model Assumptions:</span>
              <ul className="space-y-1">
                {result.assumptions.map((ass, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-emerald-400">•</span>
                    <span>{ass}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
