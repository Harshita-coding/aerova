'use client';

import React, { useState } from 'react';
import { Settings, X, Trash2, Download, Key, ShieldCheck } from 'lucide-react';
import { HouseholdProfile } from '@/types/household';
import { AQIScaleType } from '@/types/airQuality';
import { Modal } from '@/components/ui/Modal';
import { ScaleSelector } from '@/components/ui/ScaleSelector';
import { localDateKey } from '@/lib/utils/date';

interface SettingsModalProps {
  onClose: () => void;
  profile: HouseholdProfile;
  onUpdateScale: (scale: AQIScaleType) => void;
  onResetAllData: () => void;
}

const TITLE_ID = 'settings-title';

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, profile, onUpdateScale, onResetAllData }) => {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `aerova_household_data_${localDateKey()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal labelledBy={TITLE_ID} onClose={onClose}>
      <div className="flex items-center justify-between pb-4 border-b border-aerova-border">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <h2 id={TITLE_ID} className="text-lg font-bold text-aerova-cream">Platform Settings &amp; Privacy</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close settings" className="p-1 rounded-lg text-aerova-muted hover:text-aerova-cream">
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-5 pt-4 text-xs">
        <div className="p-3.5 rounded-xl bg-aerova-card border border-aerova-border space-y-2">
          <div className="font-semibold text-aerova-cream">Preferred Air Quality Index Standard</div>
          <p className="text-[11px] text-aerova-muted">Select the calculation formula used for dashboard cards. We always explicitly identify the scale.</p>
          <ScaleSelector variant="card" value={profile.preferences.aqiScalePreference} onChange={onUpdateScale} />
        </div>

        <div className="p-3.5 rounded-xl bg-aerova-card border border-aerova-border space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-aerova-cream">
              <Key className="w-3.5 h-3.5 text-purple-400" aria-hidden="true" />
              <span>Google Gemini Assistant</span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] bg-purple-950 border border-purple-500/40 text-purple-300 font-mono">Server-Side Route</span>
          </div>
          <p className="text-[11px] text-aerova-muted leading-relaxed">
            Ask AEROVA calls Google Gemini through a server-side Next.js route, so the API key never reaches your browser. If the server has no{' '}
            <code className="text-emerald-400">GEMINI_API_KEY</code>, the assistant tells you it is not configured; it does not substitute canned answers.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-aerova-card border border-aerova-border space-y-2">
          <div className="flex items-center gap-2 font-semibold text-aerova-cream">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>Privacy &amp; Data Handling</span>
          </div>
          <ul className="text-[11px] text-aerova-muted leading-relaxed list-disc pl-4 space-y-1">
            <li>Your household profile, missions and preferences are stored only in this browser (localStorage). AEROVA has no accounts and no database.</li>
            <li>To show air quality, the coordinates of your selected city (rounded to about 1 km) are sent to Open-Meteo via our server.</li>
            <li>When you use Ask AEROVA, your question, the readings shown and your household health flags are sent to Google Gemini. Member names and saved locations are not.</li>
          </ul>

          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportData}
              className="px-3 py-1.5 rounded-lg bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-aerova-cream flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span>Export Profile JSON</span>
            </button>

            {confirmingReset ? (
              <div role="alertdialog" aria-label="Confirm reset" className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-500/60 text-rose-200">
                <span>Delete all profile and mission data?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetAllData();
                    onClose();
                  }}
                  className="px-2 py-0.5 rounded bg-rose-700 text-white font-semibold hover:bg-rose-600"
                >
                  Yes, reset
                </button>
                <button type="button" onClick={() => setConfirmingReset(false)} className="px-2 py-0.5 rounded border border-rose-500/50 hover:bg-rose-900/40">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="px-3 py-1.5 rounded-lg bg-rose-950/40 border border-rose-600/40 hover:bg-rose-900/40 text-rose-300 flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset All Local Data</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-aerova-border mt-6 flex justify-end">
        <button type="button" onClick={onClose} className="px-5 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-700 text-white rounded-lg transition-colors">
          Close
        </button>
      </div>
    </Modal>
  );
};
