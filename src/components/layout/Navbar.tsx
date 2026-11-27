'use client';

import React from 'react';
import { 
  Wind, 
  MapPin, 
  ShieldAlert, 
  UserCheck, 
  Settings, 
  Sparkles,
  ChevronDown
} from 'lucide-react';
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
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = React.useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'explorer', label: 'Air Explorer' },
    { id: 'planner', label: 'Daily Planner' },
    { id: 'smog-survival', label: 'Smog Survival' },
    { id: 'indoor', label: 'Indoor Guardian' },
    { id: 'simulator', label: 'What-If Simulator' },
    { id: 'missions', label: 'Missions' },
    { id: 'copilot', label: 'Ask AEROVA' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-aerova-border bg-aerova-bg/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => onTabChange('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-glow-emerald">
              <Wind className="w-6 h-6 text-aerova-cream" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-aerova-cream">AEROVA</span>
                <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/30 text-emerald-300">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] text-aerova-muted hidden sm:block">Understand Your Air. Own Your Day.</p>
            </div>
          </div>

          {/* Location Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsLocationDropdownOpen(!isLocationDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-xs text-aerova-cream transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span className="max-w-[140px] sm:max-w-[180px] truncate font-medium">
                {profile.activeLocation?.name || airData?.location.name || 'Select Location'}
              </span>
              <ChevronDown className="w-3 h-3 text-aerova-muted" />
            </button>

            {isLocationDropdownOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-xl bg-aerova-card border border-aerova-border shadow-2xl py-2 z-50">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-aerova-muted uppercase tracking-wider">
                  Select Monitored City
                </div>
                {profile.savedLocations.map((loc) => (
                  <button
                    key={loc.id}
                    onClick={() => {
                      onSelectLocation(loc);
                      setIsLocationDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-aerova-surface transition-colors ${
                      profile.activeLocation?.id === loc.id
                        ? 'text-emerald-300 font-semibold bg-emerald-950/30'
                        : 'text-aerova-cream'
                    }`}
                  >
                    <span>{loc.name}</span>
                    {loc.isDefault && (
                      <span className="text-[9px] bg-aerova-surface px-1.5 py-0.5 rounded text-aerova-muted">
                        Default
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live AQI Badge */}
            {airData && (
              <div 
                onClick={() => onTabChange('explorer')}
                className={`hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer border ${airData.current.aqi.badgeBg} ${airData.current.aqi.badgeBorder} ${airData.current.aqi.badgeText}`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: airData.current.aqi.color }} />
                <span>AQI {airData.current.aqi.aqiValue}</span>
                <span className="text-[10px] opacity-80">({airData.current.aqi.category})</span>
              </div>
            )}

            {/* Smog Survival Quick Toggle */}
            <button
              onClick={onToggleSmogSurvival}
              title="Toggle Smog Survival Protocol"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                isSmogSurvivalActive
                  ? 'bg-rose-950/80 border-rose-500/60 text-rose-300 shadow-glow-rose animate-pulse-subtle'
                  : 'bg-aerova-surface border-aerova-border hover:border-amber-500/40 text-aerova-cream'
              }`}
            >
              <ShieldAlert className={`w-3.5 h-3.5 ${isSmogSurvivalActive ? 'text-rose-400' : 'text-amber-400'}`} />
              <span className="hidden sm:inline">Smog Shield</span>
            </button>

            {/* Profile Button */}
            <button
              onClick={onOpenProfile}
              title="Household Profile & Vulnerabilities"
              className="p-2 rounded-lg bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-aerova-cream transition-colors relative"
            >
              <UserCheck className="w-4 h-4 text-emerald-400" />
              {(profile.vulnerabilities.hasChildren || profile.vulnerabilities.hasElderly || profile.vulnerabilities.hasRespiratorySensitive) && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-aerova-bg" />
              )}
            </button>

            {/* Settings Button */}
            <button
              onClick={onOpenSettings}
              title="Settings & Privacy"
              className="p-2 rounded-lg bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-aerova-cream transition-colors"
            >
              <Settings className="w-4 h-4 text-aerova-muted hover:text-aerova-cream" />
            </button>
          </div>
        </div>

        {/* Horizontal Navigation Tabs */}
        <nav className="flex space-x-1 overflow-x-auto py-2 scrollbar-none border-t border-aerova-border/50">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                activeTab === item.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-aerova-muted hover:text-aerova-cream hover:bg-aerova-surface'
              }`}
            >
              {item.id === 'copilot' && <Sparkles className="w-3 h-3 text-emerald-300" />}
              {item.label}
              {item.id === 'smog-survival' && isSmogSurvivalActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
              )}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
};
