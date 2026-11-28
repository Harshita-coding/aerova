'use client';

import React, { useState } from 'react';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { HouseholdProfile, CookingArrangement, CommuteMode } from '@/types/household';

interface OnboardingModalProps {
  onClose: () => void;
  profile: HouseholdProfile;
  onSaveProfile: (updated: HouseholdProfile) => void;
}

const TITLE_ID = 'onboarding-title';

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  onClose,
  profile,
  onSaveProfile,
}) => {
  const [step, setStep] = useState(1);
  const [localProfile, setLocalProfile] = useState<HouseholdProfile>(profile);

  const handleFinish = () => {
    const updated = {
      ...localProfile,
      hasCompletedOnboarding: true,
    };
    onSaveProfile(updated);
    onClose();
  };

  return (
    <Modal labelledBy={TITLE_ID} onClose={onClose}>
        {/* Glow Header */}
        <div className="absolute -top-16 -left-16 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" aria-hidden="true" />

        {/* Step Indicator */}
        <div className="flex items-center justify-between pb-4 border-b border-aerova-border mb-6">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-emerald-950/80 border border-emerald-600/40 text-emerald-400 font-bold text-sm flex items-center justify-center">
              {step}/3
            </span>
            <h2 id={TITLE_ID} className="text-lg font-bold text-aerova-cream">
              {step === 1 && 'Household Vulnerability Profile'}
              {step === 2 && 'Indoor Environment & Filtration'}
              {step === 3 && 'Daily Commute & Movement'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-aerova-muted hover:text-aerova-cream px-2 py-1"
          >
            Skip for now
          </button>
        </div>

        {/* Step 1: Vulnerability */}
        {step === 1 && (
          <div className="space-y-4">
            <p className="text-xs text-aerova-muted leading-relaxed">
              AEROVA customizes safety margins and action triggers based on who lives in your home. All data is kept strictly on your device.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <label className="flex items-start gap-3 p-3 rounded-xl bg-aerova-card border border-aerova-border cursor-pointer hover:border-emerald-500/40 transition-colors">
                <input
                  type="checkbox"
                  checked={localProfile.vulnerabilities.hasChildren}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      vulnerabilities: {
                        ...localProfile.vulnerabilities,
                        hasChildren: e.target.checked,
                      },
                    })
                  }
                  className="mt-1 rounded accent-emerald-500"
                />
                <div>
                  <div className="text-sm font-semibold text-aerova-cream">Children / Infants</div>
                  <div className="text-[11px] text-aerova-muted">Children breathe more air for their body size; AEROVA applies stricter triggers.</div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl bg-aerova-card border border-aerova-border cursor-pointer hover:border-emerald-500/40 transition-colors">
                <input
                  type="checkbox"
                  checked={localProfile.vulnerabilities.hasElderly}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      vulnerabilities: {
                        ...localProfile.vulnerabilities,
                        hasElderly: e.target.checked,
                      },
                    })
                  }
                  className="mt-1 rounded accent-emerald-500"
                />
                <div>
                  <div className="text-sm font-semibold text-aerova-cream">Elderly Family Members</div>
                  <div className="text-[11px] text-aerova-muted">Higher cardiovascular & cold-weather smog vulnerability.</div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl bg-aerova-card border border-aerova-border cursor-pointer hover:border-emerald-500/40 transition-colors">
                <input
                  type="checkbox"
                  checked={localProfile.vulnerabilities.hasRespiratorySensitive}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      vulnerabilities: {
                        ...localProfile.vulnerabilities,
                        hasRespiratorySensitive: e.target.checked,
                      },
                    })
                  }
                  className="mt-1 rounded accent-emerald-500"
                />
                <div>
                  <div className="text-sm font-semibold text-aerova-cream">Asthma / Bronchial Issues</div>
                  <div className="text-[11px] text-aerova-muted">Lowers alert thresholds and adds reminders to keep your clinician&apos;s action plan handy.</div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl bg-aerova-card border border-aerova-border cursor-pointer hover:border-emerald-500/40 transition-colors">
                <input
                  type="checkbox"
                  checked={localProfile.vulnerabilities.hasCardiovascularSensitive}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      vulnerabilities: {
                        ...localProfile.vulnerabilities,
                        hasCardiovascularSensitive: e.target.checked,
                      },
                    })
                  }
                  className="mt-1 rounded accent-emerald-500"
                />
                <div>
                  <div className="text-sm font-semibold text-aerova-cream">Cardiovascular Sensitivity</div>
                  <div className="text-[11px] text-aerova-muted">Fine particles are linked to extra strain on the heart; AEROVA applies stricter triggers.</div>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* Step 2: Home Environment */}
        {step === 2 && (
          <div className="space-y-4">
            <p className="text-xs text-aerova-muted leading-relaxed">
              Indoor air quality depends on your ventilation, cooking fuel, and active filtration capabilities.
            </p>

            <div className="space-y-3 pt-2">
              <div className="p-3 rounded-xl bg-aerova-card border border-aerova-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-aerova-cream">Do you have an Air Purifier?</span>
                  <input
                    type="checkbox"
                    checked={localProfile.homeEnvironment.hasAirPurifier}
                    onChange={(e) =>
                      setLocalProfile({
                        ...localProfile,
                        homeEnvironment: {
                          ...localProfile.homeEnvironment,
                          hasAirPurifier: e.target.checked,
                        },
                      })
                    }
                    className="rounded accent-emerald-500"
                  />
                </div>
                <p className="text-[11px] text-aerova-muted">
                  Enables smart run-timer advice and CADR bedroom pre-scrub instructions.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-aerova-card border border-aerova-border">
                <label htmlFor="ob-cooking" className="block text-sm font-semibold text-aerova-cream mb-1">
                  Primary Cooking Fuel &amp; Kitchen Setup
                </label>
                <select
                  id="ob-cooking"
                  value={localProfile.homeEnvironment.cookingArrangement}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      homeEnvironment: {
                        ...localProfile.homeEnvironment,
                        cookingArrangement: e.target.value as CookingArrangement,
                      },
                    })
                  }
                  className="w-full text-xs bg-aerova-surface border border-aerova-border rounded-lg p-2 text-aerova-cream focus:outline-none focus:border-emerald-500"
                >
                  <option value="lpg_gas">LPG / Piped Gas Stove</option>
                  <option value="electric_induction">Electric Induction / Ceramic</option>
                  <option value="traditional_stove">Traditional / Biomass / Chulha</option>
                  <option value="open_kitchen">Open Kitchen Concept (No Partition)</option>
                </select>
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="checkbox"
                    id="chk-exhaust"
                    checked={localProfile.homeEnvironment.hasKitchenExhaust}
                    onChange={(e) =>
                      setLocalProfile({
                        ...localProfile,
                        homeEnvironment: {
                          ...localProfile.homeEnvironment,
                          hasKitchenExhaust: e.target.checked,
                        },
                      })
                    }
                    className="rounded accent-emerald-500"
                  />
                  <label htmlFor="chk-exhaust" className="text-xs text-aerova-muted">
                    Has functional chimney or mechanical exhaust fan
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Commute Habits */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="text-xs text-aerova-muted leading-relaxed">
              Your commute mode strongly dictates your daily peak exposure load.
            </p>

            <div className="space-y-3 pt-2">
              <div className="p-3 rounded-xl bg-aerova-card border border-aerova-border">
                <label htmlFor="ob-commute" className="block text-sm font-semibold text-aerova-cream mb-1">
                  Primary Daily Commute Mode
                </label>
                <select
                  id="ob-commute"
                  value={localProfile.commuteHabits.primaryMode}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      commuteHabits: {
                        ...localProfile.commuteHabits,
                        primaryMode: e.target.value as CommuteMode,
                      },
                    })
                  }
                  className="w-full text-xs bg-aerova-surface border border-aerova-border rounded-lg p-2 text-aerova-cream focus:outline-none focus:border-emerald-500"
                >
                  <option value="metro_train">Underground Metro / Train (Low Exposure)</option>
                  <option value="air_conditioned_car">AC Car / Cab (Recirculation Available)</option>
                  <option value="auto_rickshaw_two_wheeler">Auto-Rickshaw / Two-Wheeler (High Roadway Exposure)</option>
                  <option value="bus">Public Bus (Variable Road Exposure)</option>
                  <option value="walking_cycling">Walking / Cycling (High Aerobic Inhalation)</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-aerova-card border border-aerova-border flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-aerova-cream">Typical Commute Duration</span>
                  <p className="text-[11px] text-aerova-muted">Minutes spent in transit one-way</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={localProfile.commuteHabits.typicalDurationMinutes}
                    onChange={(e) =>
                      setLocalProfile({
                        ...localProfile,
                        commuteHabits: {
                          ...localProfile.commuteHabits,
                          typicalDurationMinutes: Math.max(5, parseInt(e.target.value) || 30),
                        },
                      })
                    }
                    className="w-16 bg-aerova-surface border border-aerova-border rounded-lg p-1.5 text-xs text-center text-aerova-cream"
                  />
                  <span className="text-xs text-aerova-muted">mins</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-aerova-border mt-6">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="px-4 py-2 text-xs text-aerova-cream hover:bg-aerova-card rounded-lg transition-colors"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition-colors shadow-glow-emerald"
            >
              <span>Continue</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition-colors shadow-glow-emerald"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Complete Setup &amp; View Intelligence</span>
            </button>
          )}
        </div>
    </Modal>
  );
};
