'use client';

import React from 'react';
import { 
  Settings, 
  X, 
  Trash2, 
  Download, 
  Key, 
  ShieldCheck, 
  Info,
  CheckCircle2
} from 'lucide-react';
import { HouseholdProfile } from '@/types/household';
import { AQIScaleType } from '@/types/airQuality';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: HouseholdProfile;
  onUpdateScale: (scale: AQIScaleType) => void;
  onResetAllData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  profile,
  onUpdateScale,
  onResetAllData,
}) => {
  if (!isOpen) return null;

  const handleExportData = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(profile, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `aerova_household_data_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl bg-aerova-surface border border-aerova-border shadow-2xl p-6 relative">
        <div className="flex items-center justify-between pb-4 border-b border-aerova-border">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-aerova-cream">Platform Settings & Privacy</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-aerova-muted hover:text-aerova-cream">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5 pt-4 text-xs">
          {/* AQI Scale Preference */}
          <div className="p-3.5 rounded-xl bg-aerova-card border border-aerova-border space-y-2">
            <div className="font-semibold text-aerova-cream">Preferred Air Quality Index Standard</div>
            <p className="text-[11px] text-aerova-muted">
              Select the calculation formula used for dashboard cards. We always explicitly identify the scale.
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => onUpdateScale('US_EPA')}
                className={`p-2 rounded-lg border text-center transition-all ${
                  profile.preferences.aqiScalePreference === 'US_EPA'
                    ? 'bg-emerald-950 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-aerova-surface border-aerova-border text-aerova-muted'
                }`}
              >
                US EPA (0-500)
              </button>
              <button
                onClick={() => onUpdateScale('INDIAN_NAQI')}
                className={`p-2 rounded-lg border text-center transition-all ${
                  profile.preferences.aqiScalePreference === 'INDIAN_NAQI'
                    ? 'bg-emerald-950 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-aerova-surface border-aerova-border text-aerova-muted'
                }`}
              >
                Indian NAQI (CPCB)
              </button>
              <button
                onClick={() => onUpdateScale('EUROPEAN_AQI')}
                className={`p-2 rounded-lg border text-center transition-all ${
                  profile.preferences.aqiScalePreference === 'EUROPEAN_AQI'
                    ? 'bg-emerald-950 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-aerova-surface border-aerova-border text-aerova-muted'
                }`}
              >
                European EAQI (1-6)
              </button>
            </div>
          </div>

          {/* Gemini AI Status */}
          <div className="p-3.5 rounded-xl bg-aerova-card border border-aerova-border space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-aerova-cream">
                <Key className="w-3.5 h-3.5 text-purple-400" />
                <span>Google Gemini API Status</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] bg-purple-950 border border-purple-500/40 text-purple-300 font-mono">
                Server-Side Route Active
              </span>
            </div>
            <p className="text-[11px] text-aerova-muted leading-relaxed">
              AirCopilot routes all requests through a secure server-side Next.js route handler. If <code className="text-emerald-400">GEMINI_API_KEY</code> is not provided in your environment, the system automatically falls back to our deterministic rule-based grounding engine without interruption.
            </p>
          </div>

          {/* Privacy & Data Sovereignty */}
          <div className="p-3.5 rounded-xl bg-aerova-card border border-aerova-border space-y-2">
            <div className="flex items-center gap-2 font-semibold text-aerova-cream">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Zero-Tracking Privacy Guarantee</span>
            </div>
            <p className="text-[11px] text-aerova-muted leading-relaxed">
              Your household members, health conditions, and preferences are stored exclusively on your local device (localStorage). No medical data or exact GPS points are ever persisted on external servers.
            </p>

            <div className="pt-2 flex flex-wrap gap-2">
              <button
                onClick={handleExportData}
                className="px-3 py-1.5 rounded-lg bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-aerova-cream flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export Profile JSON</span>
              </button>

              <button
                onClick={() => {
                  if (confirm('Are you sure you want to reset all household profile and mission data?')) {
                    onResetAllData();
                    onClose();
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-950/40 border border-rose-600/40 hover:bg-rose-900/40 text-rose-300 flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset All Local Data</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-aerova-border mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
