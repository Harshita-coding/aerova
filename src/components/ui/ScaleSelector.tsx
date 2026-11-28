import React from 'react';
import { AQIScaleType } from '@/types/airQuality';

const OPTIONS: Array<{ value: AQIScaleType; label: string }> = [
  { value: 'US_EPA', label: 'US EPA (0-500)' },
  { value: 'INDIAN_NAQI', label: 'Indian NAQI (CPCB)' },
  { value: 'EUROPEAN_AQI', label: 'European EAQI (1-6)' },
];

interface ScaleSelectorProps {
  value: AQIScaleType;
  onChange: (scale: AQIScaleType) => void;
  variant?: 'pill' | 'card';
}

/** The AQI-standard switcher used in the Explorer and in Settings (one implementation, two looks). */
export const ScaleSelector: React.FC<ScaleSelectorProps> = ({ value, onChange, variant = 'pill' }) => {
  const isCard = variant === 'card';
  return (
    <div
      role="group"
      aria-label="Air quality index standard"
      className={isCard ? 'grid grid-cols-3 gap-2 pt-1' : 'flex p-1 rounded-xl bg-aerova-surface border border-aerova-border text-xs'}
    >
      {OPTIONS.map((o) => {
        const active = value === o.value;
        const cls = isCard
          ? `p-2 rounded-lg border text-center transition-all ${
              active ? 'bg-emerald-950 border-emerald-500 text-emerald-300 font-bold' : 'bg-aerova-surface border-aerova-border text-aerova-muted'
            }`
          : `px-2.5 py-1 rounded-lg transition-colors ${
              active ? 'bg-emerald-700 text-white font-semibold' : 'text-aerova-muted hover:text-aerova-cream'
            }`;
        return (
          <button key={o.value} type="button" aria-pressed={active} onClick={() => onChange(o.value)} className={cls}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
};
