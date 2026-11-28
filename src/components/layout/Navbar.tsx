'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Wind, MapPin, ShieldAlert, UserCheck, Settings, Sparkles, ChevronDown } from 'lucide-react';
import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile, SavedLocation } from '@/types/household';

interface NavbarProps {
  airData: AirQualityPayload | null;
  profile: HouseholdProfile;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onSelectLocation: (loc: SavedLocation) => void;
  isSmogSurvivalActive: boolean;
  onToggleSmogSurvival: () => void;
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'explorer', label: 'Air Explorer' },
  { id: 'planner', label: 'Daily Planner' },
  { id: 'smog-survival', label: 'Smog Survival' },
  { id: 'indoor', label: 'Indoor Guardian' },
  { id: 'simulator', label: 'What-If Simulator' },
  { id: 'missions', label: 'Missions' },
  { id: 'copilot', label: 'Ask AEROVA' },
];

const ICON_BUTTON =
  'p-2 rounded-lg bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-aerova-cream transition-colors relative';

export const Navbar: React.FC<NavbarProps> = ({
  airData,
  profile,
  activeTab,
  onTabChange,
  onOpenProfile,
  onOpenSettings,
  onSelectLocation,
  isSmogSurvivalActive,
  onToggleSmogSurvival,
}) => {
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close the location menu on Escape or when clicking elsewhere.
  useEffect(() => {
    if (!isLocationOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLocationOpen(false);
    };
    const onPointer = (e: MouseEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node)) setIsLocationOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [isLocationOpen]);

  const v = profile.vulnerabilities;
  const hasVulnerability = v.hasChildren || v.hasElderly || v.hasRespiratorySensitive || v.hasCardiovascularSensitive;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-aerova-border bg-aerova-bg/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            aria-label="AEROVA home: go to dashboard"
            className="flex items-center gap-3 text-left rounded-lg"
          >
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-glow-emerald">
              <Wind className="w-6 h-6 text-aerova-cream" aria-hidden="true" />
            </span>
            <span>
              <span className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-aerova-cream">AEROVA</span>
                <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/30 text-emerald-300">v1.0</span>
              </span>
              <span className="text-[11px] text-aerova-muted hidden sm:block">Understand Your Air. Own Your Day.</span>
            </span>
          </button>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsLocationOpen((o) => !o)}
              aria-expanded={isLocationOpen}
              aria-haspopup="true"
              aria-label={`Location: ${profile.activeLocation?.name ?? 'none selected'}. Change location`}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-xs text-aerova-cream transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span className="max-w-[140px] sm:max-w-[180px] truncate font-medium">
                {profile.activeLocation?.name || airData?.location.name || 'Select Location'}
              </span>
              <ChevronDown className="w-3 h-3 text-aerova-muted" aria-hidden="true" />
            </button>

            {isLocationOpen && (
              <div role="group" aria-label="Monitored cities" className="absolute left-0 mt-2 w-64 rounded-xl bg-aerova-card border border-aerova-border shadow-2xl py-2 z-50">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-aerova-muted uppercase tracking-wider">Select Monitored City</div>
                {profile.savedLocations.map((loc) => {
                  const active = profile.activeLocation?.id === loc.id;
                  return (
                    <button
                      type="button"
                      key={loc.id}
                      aria-current={active ? 'true' : undefined}
                      onClick={() => {
                        onSelectLocation(loc);
                        setIsLocationOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-aerova-surface transition-colors ${
                        active ? 'text-emerald-300 font-semibold bg-emerald-950/30' : 'text-aerova-cream'
                      }`}
                    >
                      <span>{loc.name}</span>
                      {loc.isDefault && <span className="text-[9px] bg-aerova-surface px-1.5 py-0.5 rounded text-aerova-muted">Default</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {airData && (
              <button
                type="button"
                onClick={() => onTabChange('explorer')}
                aria-label={`Current AQI ${airData.current.aqi.aqiValue}, ${airData.current.aqi.category}${airData.dataSource.isDemoFallback ? ', simulated sample data' : ''}. Open Air Explorer`}
                className={`hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${airData.current.aqi.badgeBg} ${airData.current.aqi.badgeBorder} ${airData.current.aqi.badgeText}`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: airData.current.aqi.color }} aria-hidden="true" />
                <span>{airData.dataSource.isDemoFallback ? 'Sample ' : ''}AQI {airData.current.aqi.aqiValue}</span>
                <span className="text-[10px] opacity-80">({airData.current.aqi.category})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSmogSurvival}
              aria-pressed={isSmogSurvivalActive}
              aria-label="Smog Shield protocol"
              title="Toggle Smog Survival Protocol"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                isSmogSurvivalActive
                  ? 'bg-rose-950/80 border-rose-500/60 text-rose-300 shadow-glow-rose animate-pulse-subtle'
                  : 'bg-aerova-surface border-aerova-border hover:border-amber-500/40 text-aerova-cream'
              }`}
            >
              <ShieldAlert className={`w-3.5 h-3.5 ${isSmogSurvivalActive ? 'text-rose-400' : 'text-amber-400'}`} aria-hidden="true" />
              <span className="hidden sm:inline">Smog Shield</span>
            </button>

            <button type="button" onClick={onOpenProfile} aria-label="Household profile and vulnerabilities" title="Household Profile & Vulnerabilities" className={ICON_BUTTON}>
              <UserCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              {hasVulnerability && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-aerova-bg" aria-hidden="true" />}
            </button>

            <button type="button" onClick={onOpenSettings} aria-label="Settings and privacy" title="Settings & Privacy" className={ICON_BUTTON}>
              <Settings className="w-4 h-4 text-aerova-muted" aria-hidden="true" />
            </button>
          </div>
        </div>

        <nav aria-label="Main sections" className="flex space-x-1 overflow-x-auto py-2 scrollbar-none border-t border-aerova-border/50">
          {NAV_ITEMS.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => onTabChange(item.id)}
              aria-current={activeTab === item.id ? 'page' : undefined}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                activeTab === item.id ? 'bg-emerald-700 text-white shadow-sm' : 'text-aerova-muted hover:text-aerova-cream hover:bg-aerova-surface'
              }`}
            >
              {item.id === 'copilot' && <Sparkles className="w-3 h-3 text-emerald-300" aria-hidden="true" />}
              {item.label}
              {item.id === 'smog-survival' && isSmogSurvivalActive && (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" aria-hidden="true" />
                  <span className="sr-only">(active)</span>
                </>
              )}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
};
