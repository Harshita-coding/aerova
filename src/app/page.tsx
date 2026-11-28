'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Wind, RefreshCw, AlertTriangle, FlaskConical } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { OnboardingModal } from '@/components/layout/OnboardingModal';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { HouseholdProfileModal } from '@/components/profile/HouseholdProfileModal';
import { SettingsModal } from '@/components/profile/SettingsModal';
import { SampleDataBanner } from '@/components/ui/SampleDataBanner';
import { useAirData } from '@/hooks/useAirData';

import { AQIScaleType } from '@/types/airQuality';
import { HouseholdProfile, SavedLocation } from '@/types/household';
import { CleanAirMission } from '@/types/recommendations';
import {
  clearAerovaStorage,
  DEFAULT_MISSIONS,
  getCompletedActionIds,
  getStoredHouseholdProfile,
  getStoredMissions,
  getStoredStreak,
  INITIAL_HOUSEHOLD_PROFILE,
  saveStoredHouseholdProfile,
  StreakData,
  toggleCompletedActionId,
} from '@/lib/storage/localStorage';
import { EMPTY_STREAK } from '@/lib/engine/missions';
import { getShieldThreshold } from '@/lib/engine/thresholds';

// Only the dashboard is needed on first paint. Every other tab (including the charting library
// used by the Explorer) is downloaded the first time it is opened.
const TabLoading = () => (
  <div role="status" className="p-10 text-center text-xs text-aerova-muted aerova-card">
    <RefreshCw className="w-5 h-5 text-emerald-400 animate-spin mx-auto mb-2" aria-hidden="true" />
    Loading…
  </div>
);

const AirQualityExplorer = dynamic(() => import('@/components/air-quality/AirQualityExplorer').then((m) => m.AirQualityExplorer), { loading: TabLoading });
const DailyPlanner = dynamic(() => import('@/components/planner/DailyPlanner').then((m) => m.DailyPlanner), { loading: TabLoading });
const SmogSurvivalMode = dynamic(() => import('@/components/smog/SmogSurvivalMode').then((m) => m.SmogSurvivalMode), { loading: TabLoading });
const IndoorGuardian = dynamic(() => import('@/components/indoor/IndoorGuardian').then((m) => m.IndoorGuardian), { loading: TabLoading });
const WhatIfSimulator = dynamic(() => import('@/components/simulator/WhatIfSimulator').then((m) => m.WhatIfSimulator), { loading: TabLoading });
const CleanAirMissions = dynamic(() => import('@/components/missions/CleanAirMissions').then((m) => m.CleanAirMissions), { loading: TabLoading });
const AirCopilot = dynamic(() => import('@/components/assistant/AirCopilot').then((m) => m.AirCopilot), { loading: TabLoading });

export default function AerovaApp() {
  const [profile, setProfile] = useState<HouseholdProfile>(INITIAL_HOUSEHOLD_PROFILE);
  const [missions, setMissions] = useState<CleanAirMission[]>(DEFAULT_MISSIONS);
  const [completedActionIds, setCompletedActionIds] = useState<string[]>([]);
  const [streakData, setStreakData] = useState<StreakData>(EMPTY_STREAK);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isSmogSurvivalManual, setIsSmogSurvivalManual] = useState(false);
  const [showWelcomeHero, setShowWelcomeHero] = useState(true);
  const mainRef = useRef<HTMLElement>(null);

  // Hydrate from localStorage once on the client. Air data is fetched only after this, so a
  // returning user's saved location is requested once instead of default-then-saved.
  useEffect(() => {
    const loadedProfile = getStoredHouseholdProfile();
    setProfile(loadedProfile);
    setMissions(getStoredMissions());
    setCompletedActionIds(getCompletedActionIds());
    setStreakData(getStoredStreak());
    if (!loadedProfile.hasCompletedOnboarding) setIsOnboardingOpen(true);
    setHydrated(true);
  }, []);

  const { airData, isLoading, error, isSample, reload, enableSampleMode, disableSampleMode } = useAirData(
    profile.activeLocation,
    profile.preferences.aqiScalePreference,
    hydrated
  );

  const goToTab = useCallback((tab: string) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    mainRef.current?.focus({ preventScroll: true });
  }, []);

  const handleToggleAction = useCallback((actionId: string) => {
    setCompletedActionIds(toggleCompletedActionId(actionId));
  }, []);

  const persistProfile = useCallback((updated: HouseholdProfile) => {
    setProfile(updated);
    saveStoredHouseholdProfile(updated);
  }, []);

  const handleSelectLocation = useCallback(
    (loc: SavedLocation) => persistProfile({ ...profile, activeLocation: loc }),
    [persistProfile, profile]
  );

  const handleUpdateScale = useCallback(
    (scale: AQIScaleType) => persistProfile({ ...profile, preferences: { ...profile.preferences, aqiScalePreference: scale } }),
    [persistProfile, profile]
  );

  const handleResetAllData = useCallback(() => {
    clearAerovaStorage();
    setProfile(INITIAL_HOUSEHOLD_PROFILE);
    setMissions(DEFAULT_MISSIONS);
    setCompletedActionIds([]);
    setStreakData(EMPTY_STREAK);
    setIsOnboardingOpen(true);
  }, []);

  const isSmogSurvivalAuto = airData ? airData.current.pollutants.pm2_5 >= getShieldThreshold(profile) : false;
  const isSmogSurvivalActive = isSmogSurvivalAuto || isSmogSurvivalManual;

  return (
    <div className="min-h-screen flex flex-col bg-aerova-bg text-aerova-cream font-sans">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-emerald-700 focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar
        airData={airData}
        profile={profile}
        activeTab={activeTab}
        onTabChange={goToTab}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onSelectLocation={handleSelectLocation}
        isSmogSurvivalActive={isSmogSurvivalActive}
        onToggleSmogSurvival={() => {
          setIsSmogSurvivalManual((v) => !v);
          goToTab('smog-survival');
        }}
      />

      <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 focus:outline-none">
        {showWelcomeHero && (
          <section aria-label="Welcome" className="relative p-6 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-aerova-surface to-teal-950/60 border border-emerald-600/30 shadow-glow-emerald overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Welcome to AEROVA • Urban Air Intelligence
                  </span>
                </div>
                <p className="text-xl sm:text-2xl font-black text-aerova-cream tracking-tight">Understand Your Air. Own Your Day.</p>
                <p className="text-xs sm:text-sm text-aerova-muted max-w-2xl leading-relaxed">
                  Transform raw particulate readings into practical, personalized daily actions. Protect children, elderly relatives, and your home without letting winter smog paralyze your everyday routine.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsOnboardingOpen(true)}
                  className="px-3.5 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-700 text-white rounded-xl shadow-glow-emerald transition-all"
                >
                  Personalize Family Shield
                </button>
                <button type="button" onClick={() => setShowWelcomeHero(false)} className="px-3 py-2 text-xs text-aerova-muted hover:text-aerova-cream">
                  Dismiss
                </button>
              </div>
            </div>
          </section>
        )}

        {isLoading && !airData && !error && (
          <div role="status" className="p-12 text-center space-y-3 aerova-card">
            <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin mx-auto" aria-hidden="true" />
            <h2 className="text-sm font-bold text-aerova-cream">Fetching Live Atmospheric Readings...</h2>
            <p className="text-xs text-aerova-muted">Requesting Open-Meteo particulate forecasts for {profile.activeLocation.name}...</p>
          </div>
        )}

        {error && !airData && (
          <div role="alert" className="p-6 rounded-2xl bg-amber-950/40 border border-amber-600/40 space-y-3 text-sm text-amber-200">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-5 h-5 text-amber-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <p className="text-xs text-amber-200/90">
              AEROVA only shows real measurements as live data, so nothing is displayed until the provider responds. You can retry, or
              explore the app with clearly-labelled simulated sample data.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={reload} className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-700 text-white rounded-xl">
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Retry live data
              </button>
              <button type="button" onClick={enableSampleMode} className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-amber-500/50 hover:bg-amber-900/40 rounded-xl">
                <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                Explore with sample data
              </button>
            </div>
          </div>
        )}

        {airData && isSample && <SampleDataBanner onRetryLive={disableSampleMode} />}

        {airData && (
          <>
            {activeTab === 'dashboard' && (
              <Dashboard
                airData={airData}
                profile={profile}
                completedActionIds={completedActionIds}
                onToggleAction={handleToggleAction}
                onNavigateTab={goToTab}
                onOpenSmogSurvival={() => goToTab('smog-survival')}
                streakData={streakData}
              />
            )}
            {activeTab === 'explorer' && <AirQualityExplorer airData={airData} onScaleChange={handleUpdateScale} />}
            {activeTab === 'planner' && (
              <DailyPlanner airData={airData} profile={profile} completedActionIds={completedActionIds} onToggleAction={handleToggleAction} onNavigateTab={goToTab} />
            )}
            {activeTab === 'smog-survival' && (
              <SmogSurvivalMode
                airData={airData}
                profile={profile}
                isManualOverride={isSmogSurvivalManual}
                onToggleManualOverride={() => setIsSmogSurvivalManual((v) => !v)}
              />
            )}
            {activeTab === 'indoor' && <IndoorGuardian profile={profile} />}
            {activeTab === 'simulator' && <WhatIfSimulator hourlyData={airData.hourly} />}
            {activeTab === 'missions' && (
              <CleanAirMissions missions={missions} streakData={streakData} onUpdateMissions={setMissions} onUpdateStreak={setStreakData} />
            )}
            {activeTab === 'copilot' && <AirCopilot airData={airData} profile={profile} />}
          </>
        )}
      </main>

      {isOnboardingOpen && (
        <OnboardingModal onClose={() => setIsOnboardingOpen(false)} profile={profile} onSaveProfile={persistProfile} />
      )}
      {isProfileModalOpen && (
        <HouseholdProfileModal onClose={() => setIsProfileModalOpen(false)} profile={profile} onSaveProfile={persistProfile} />
      )}
      {isSettingsModalOpen && (
        <SettingsModal onClose={() => setIsSettingsModalOpen(false)} profile={profile} onUpdateScale={handleUpdateScale} onResetAllData={handleResetAllData} />
      )}

      <footer className="w-full border-t border-aerova-border bg-aerova-surface/60 py-6 text-xs text-aerova-muted mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-600/30 flex items-center justify-center">
              <Wind className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            </div>
            <span className="font-semibold text-aerova-cream">AEROVA</span>
            <span>— PromptWars Virtual • Main Challenge 06</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px]">
            <span>Atmospheric data: Open-Meteo &amp; Copernicus CAMS</span>
            <span aria-hidden="true">•</span>
            <span>AI reasoning: Google Gemini</span>
            <span aria-hidden="true">•</span>
            <button type="button" onClick={() => setIsSettingsModalOpen(true)} className="hover:text-aerova-cream underline">
              Privacy &amp; Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
