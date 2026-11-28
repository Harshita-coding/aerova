import React from 'react';
import { FlaskConical } from 'lucide-react';

interface SampleDataBannerProps {
  onRetryLive: () => void;
}

/** Shown whenever the app is displaying simulated data, so it can never be mistaken for live readings. */
export const SampleDataBanner: React.FC<SampleDataBannerProps> = ({ onRetryLive }) => (
  <div role="status" className="p-3.5 rounded-xl bg-amber-950/50 border border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-200">
    <div className="flex items-start gap-2">
      <FlaskConical className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
      <span>
        <strong>Sample data (simulated).</strong> These numbers are not real measurements for this location. Do not use them to make
        health decisions.
      </span>
    </div>
    <button type="button" onClick={onRetryLive} className="underline font-semibold hover:text-white self-start sm:self-auto">
      Switch to live data
    </button>
  </div>
);
