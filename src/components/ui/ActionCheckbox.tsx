import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface ActionCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  /** Accessible name, e.g. the action's title. */
  label: string;
  tone?: 'emerald' | 'rose';
  size?: 'sm' | 'md';
}

/** Keyboard- and screen-reader-accessible tick box used by every checklist in the app. */
export const ActionCheckbox: React.FC<ActionCheckboxProps> = ({ checked, onToggle, label, tone = 'emerald', size = 'md' }) => {
  const box = size === 'sm' ? 'w-4 h-4 rounded' : 'w-5 h-5 rounded-md';
  const icon = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';
  const on = tone === 'rose' ? 'bg-rose-600 border-rose-500 text-white' : 'bg-emerald-700 border-emerald-500 text-white';
  const off = tone === 'rose' ? 'border-aerova-border hover:border-rose-500 text-transparent' : 'border-aerova-border hover:border-emerald-500 text-transparent';
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`${box} mt-0.5 shrink-0 flex items-center justify-center border transition-colors ${checked ? on : off}`}
    >
      <CheckCircle2 className={`${icon} fill-current`} aria-hidden="true" />
    </button>
  );
};
