'use client';

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { OnboardingModal } from '@/components/layout/OnboardingModal';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { AirQualityExplorer } from '@/components/air-quality/AirQualityExplorer';
import { DailyPlanner } from '@/components/planner/DailyPlanner';
import { SmogSurvivalMode } from '@/components/smog/SmogSurvivalMode';
import { IndoorGuardian } from '@/components/indoor/IndoorGuardian';
import { AirCopilot } from '@/components/assistant/AirCopilot';
import { WhatIfSimulator } from '@/components/simulator/WhatIfSimulator';
import { CleanAirMissions } from '@/components/missions/CleanAirMissions';
import { HouseholdProfileModal } from '@/components/profile/HouseholdProfileModal';
import { SettingsModal } from '@/components/profile/SettingsModal';

import { AirQualityPayload, AQIScaleType } from '@/types/airQuality';
import { HouseholdProfile, SavedLocation } from '@/types/household';
import { CleanAirMission } from '@/types/recommendations';
import { 
  getStoredHouseholdProfile, 
  saveStoredHouseholdProfile, 
  getStoredMissions, 
  getCompletedActionIds, 
  toggleCompletedActionId, 
  getStoredStreak,
  saveStoredStreak,
  INITIAL_HOUSEHOLD_PROFILE,
  DEFAULT_MISSIONS
} from '@/lib/storage/localStorage';
import { generateRealisticDemoData } from '@/lib/aqi/demoData';

import { 
  Wind, 
  Sparkles, 
  ShieldAlert, 
  CheckCircle2, 
  RefreshCw, 
  AlertTriangle,
  ArrowRight,
  Info
} from 'lucide-react';

export default function AerovaApp() {
  // Local state
  const [profile, setProfile] = useState<HouseholdProfile>(INITIAL_HOUSEHOLD_PROFILE);
  const [missions, setMissions] = useState<CleanAirMission[]>(DEFAULT_MISSIONS);
  const [completedActionIds, setCompletedActionIds] = useState<string[]>([]);
  const [streakData, setStreakData] = useState({ currentStreak: 3, lastActiveDate: '', totalXp: 145 });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [airData, setAirData] = useState<AirQualityPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Modals & Overrides
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isSmogSurvivalManual, setIsSmogSurvivalManual] = useState<boolean>(false);
  const [showWelcomeHero, setShowWelcomeHero] = useState<boolean>(true);

  // Initial client hydration from localStorage
  useEffect(() => {
    const loadedProfile = getStoredHouseholdProfile();
    const loadedMissions = getStoredMissions();
    const loadedActions = getCompletedActionIds();
    const loadedStreak = getStoredStreak();

    setProfile(loadedProfile);
    setMissions(loadedMissions);
    setCompletedActionIds(loadedActions);
    setStreakData(loadedStreak);

    if (!loadedProfile.hasCompletedOnboarding) {
      setIsOnboardingOpen(true);
    }
  }, []);

  // Fetch air quality data when active location or scale changes
  const loadAirData = async (loc?: SavedLocation, scale?: AQIScaleType) => {
    const targetLoc = loc || profile.activeLocation;
    const targetScale = scale || profile.preferences.aqiScalePreference;
    setIsLoading(true);
    setLoadError(null);

    try {
      const res = await fetch(
        `/api/air-quality?lat=${targetLoc.latitude}&lon=${targetLoc.longitude}&name=${encodeURIComponent(targetLoc.name)}&scale=${targetScale}`
      );

      if (!res.ok) {
        throw new Error(`HTTP Error ${res.status}`);
      }

      const data: AirQualityPayload = await res.json();
      setAirData(data);
    } catch (err: any) {
      console.warn('Live API fetch encountered an issue. Using verified diurnal simulation demo data:', err);
      // Fallback cleanly to diurnal simulation demo dataset
      const fallback = generateRealisticDemoData(
        targetLoc.name,
        targetLoc.latitude,
        targetLoc.longitude,
        targetScale
      );
      setAirData(fallback);
      setLoadError('Using demonstration dataset due to temporary upstream connectivity.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAirData(profile.activeLocation, profile.preferences.aqiScalePreference);
  }, [profile.activeLocation, profile.preferences.aqiScalePreference]);

  // Handler functions
  const handleToggleAction = (actionId: string) => {
    const updated = toggleCompletedActionId(actionId);
    setCompletedActionIds(updated);
  };

  const handleSelectLocation = (loc: SavedLocation) => {
    const updated = {
      ...profile,
      activeLocation: loc,
    };
    setProfile(updated);
    saveStoredHouseholdProfile(updated);
  };

  const handleSaveProfile = (updated: HouseholdProfile) => {
    setProfile(updated);
    saveStoredHouseholdProfile(updated);
  };

  const handleUpdateScale = (scale: AQIScaleType) => {
    const updated = {
      ...profile,
      preferences: {
        ...profile.preferences,
        aqiScalePreference: scale,
      },
    };
    setProfile(updated);
    saveStoredHouseholdProfile(updated);
  };

  const handleResetAllData = () => {
    localStorage.clear();
    setProfile(INITIAL_HOUSEHOLD_PROFILE);
    setMissions(DEFAULT_MISSIONS);
    setCompletedActionIds([]);
    setStreakData({ currentStreak: 1, lastActiveDate: '', totalXp: 0 });
    setIsOnboardingOpen(true);
  };

  // Determine if Smog Survival is auto-active
  const isSmogSurvivalAuto = (airData?.current.pollutants.pm2_5 || 0) >= 120;
  const isSmogSurvivalActive = isSmogSurvivalAuto || isSmogSurvivalManual;

  return (
    <div className="min-h-screen flex flex-col bg-aerova-bg text-aerova-cream font-sans">
      {/* Top Sticky Navbar */}
      <Navbar
        airData={airData}
        profile={profile}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onSelectLocation={handleSelectLocation}
        isSmogSurvivalActive={isSmogSurvivalActive}
        onToggleSmogSurvival={() => {
          setIsSmogSurvivalManual(!isSmogSurvivalManual);
          setActiveTab('smog-survival');
        }}
      />

      {/* Main App Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Welcome Landing Experience (Dismissible Banner) */}
        {showWelcomeHero && (
          <div className="relative p-6 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-aerova-surface to-teal-950/60 border border-emerald-600/30 shadow-glow-emerald overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Welcome to AEROVA • Urban Air Intelligence
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-aerova-cream tracking-tight">
                  Understand Your Air. Own Your Day.
                </h1>
                <p className="text-xs sm:text-sm text-aerova-muted max-w-2xl leading-relaxed">
                  Transform raw particulate readings into practical, personalized daily actions. Protect children, elderly relatives, and your home without letting winter smog paralyze your everyday routine.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => setIsOnboardingOpen(true)}
                  className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-glow-emerald transition-all"
                >
                  Personalize Family Shield
                </button>
                <button
                  onClick={() => setShowWelcomeHero(false)}
                  className="px-3 py-2 text-xs text-aerova-muted hover:text-aerova-cream"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Global Loading State */}
        {isLoading && !airData && (
          <div className="p-12 text-center space-y-3 aerova-card">
            <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
            <h2 className="text-sm font-bold text-aerova-cream">Fetching Live Atmospheric Readings...</h2>
            <p className="text-xs text-aerova-muted">Ingesting Open-Meteo particulate forecasts and modeling local exposure...</p>
          </div>
        )}

        {/* Global Error Banner */}
        {loadError && (
          <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-600/40 flex items-center justify-between text-xs text-amber-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>{loadError}</span>
            </div>
            <button
              onClick={() => loadAirData()}
              className="text-xs underline hover:text-white font-medium"
            >
              Retry Live Sync
            </button>
          </div>
        )}

        {/* Dynamic Tab Rendering */}
        {airData && (
          <>
            {activeTab === 'dashboard' && (
              <Dashboard
                airData={airData}
                profile={profile}
                completedActionIds={completedActionIds}
                onToggleAction={handleToggleAction}
                onNavigateTab={(tab) => {
                  setActiveTab(tab);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenSmogSurvival={() => {
                  setActiveTab('smog-survival');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                streakData={streakData}
              />
            )}

            {activeTab === 'explorer' && (
              <AirQualityExplorer
                airData={airData}
                onScaleChange={handleUpdateScale}
              />
            )}

            {activeTab === 'planner' && (
              <DailyPlanner
                airData={airData}
                profile={profile}
                completedActionIds={completedActionIds}
                onToggleAction={handleToggleAction}
                onNavigateTab={(tab) => {
                  setActiveTab(tab);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeTab === 'smog-survival' && (
              <SmogSurvivalMode
                airData={airData}
                profile={profile}
                isManualOverride={isSmogSurvivalManual}
                onToggleManualOverride={() => setIsSmogSurvivalManual(!isSmogSurvivalManual)}
                onNavigateTab={(tab) => {
                  setActiveTab(tab);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeTab === 'indoor' && (
              <IndoorGuardian />
            )}

            {activeTab === 'simulator' && (
              <WhatIfSimulator hourlyData={airData.hourly} />
            )}

            {activeTab === 'missions' && (
              <CleanAirMissions
                missions={missions}
                streakData={streakData}
                onUpdateMissions={setMissions}
                onUpdateStreak={setStreakData}
              />
            )}

            {activeTab === 'copilot' && (
              <AirCopilot airData={airData} profile={profile} />
            )}
          </>
        )}
      </main>

      {/* Global Modals */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        profile={profile}
        onSaveProfile={handleSaveProfile}
      />

      <HouseholdProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profile={profile}
        onSaveProfile={handleSaveProfile}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        profile={profile}
        onUpdateScale={handleUpdateScale}
        onResetAllData={handleResetAllData}
      />

      {/* Footer */}
      <footer className="w-full border-t border-aerova-border bg-aerova-surface/60 py-6 text-xs text-aerova-muted mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-600/30 flex items-center justify-center">
              <Wind className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <span className="font-semibold text-aerova-cream">AEROVA</span>
            <span>— PromptWars Virtual • Main Challenge 06</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span>Weather & Atmospheric Data: Open-Meteo & Copernicus CAMS</span>
            <span>•</span>
            <span>AI Reasoning: Google Gemini</span>
            <span>•</span>
            <button onClick={() => setIsSettingsModalOpen(true)} className="hover:text-aerova-cream underline">
              Privacy & Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
