'use client';

import React, { useState } from 'react';
import { UserCheck, X, Plus, Trash2, MapPin } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { HouseholdProfile, SavedLocation, CookingArrangement } from '@/types/household';
import { sanitizeLine } from '@/lib/utils/sanitize';

interface HouseholdProfileModalProps {
  onClose: () => void;
  profile: HouseholdProfile;
  onSaveProfile: (updated: HouseholdProfile) => void;
}

const TITLE_ID = 'household-profile-title';
const COORDINATE = /^-?\d{1,3}(\.\d+)?$/;

export const HouseholdProfileModal: React.FC<HouseholdProfileModalProps> = ({
  onClose,
  profile,
  onSaveProfile,
}) => {
  const [localProfile, setLocalProfile] = useState<HouseholdProfile>(profile);
  const [newCityName, setNewCityName] = useState('');
  const [newCityLat, setNewCityLat] = useState('');
  const [newCityLon, setNewCityLon] = useState('');
  const [locationError, setLocationError] = useState<string | null>(null);

  const handleSave = () => {
    onSaveProfile(localProfile);
    onClose();
  };

  const handleAddLocation = () => {
    setLocationError(null);
    if (!newCityName.trim() || !newCityLat.trim() || !newCityLon.trim()) {
      setLocationError('Please provide a city name, latitude, and longitude.');
      return;
    }
    const lat = COORDINATE.test(newCityLat.trim()) ? Number(newCityLat) : NaN;
    const lon = COORDINATE.test(newCityLon.trim()) ? Number(newCityLon) : NaN;
    if (isNaN(lat) || lat < -90 || lat > 90) {
      setLocationError('Latitude must be a valid number between -90 and 90.');
      return;
    }
    if (isNaN(lon) || lon < -180 || lon > 180) {
      setLocationError('Longitude must be a valid number between -180 and 180.');
      return;
    }

    const newLoc: SavedLocation = {
      id: `loc-${Date.now()}`,
      name: sanitizeLine(newCityName, 80),
      latitude: Math.round(lat * 10000) / 10000,
      longitude: Math.round(lon * 10000) / 10000,
      isDefault: false,
    };

    setLocalProfile({
      ...localProfile,
      savedLocations: [...localProfile.savedLocations, newLoc],
    });

    setNewCityName('');
    setNewCityLat('');
    setNewCityLon('');
    setLocationError(null);
  };

  const handleDeleteLocation = (id: string) => {
    const remaining = localProfile.savedLocations.filter((l) => l.id !== id);
    if (remaining.length === 0) return;
    setLocalProfile({
      ...localProfile,
      savedLocations: remaining,
      // never leave the active location pointing at a city that was just removed
      activeLocation: localProfile.activeLocation.id === id ? remaining[0] : localProfile.activeLocation,
    });
  };

  return (
    <Modal labelledBy={TITLE_ID} onClose={onClose} widthClass="max-w-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-aerova-border">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
            <h2 id={TITLE_ID} className="text-lg font-bold text-aerova-cream">Household Profile &amp; Preferences</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close household profile" className="p-1 rounded-lg text-aerova-muted hover:text-aerova-cream">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 pt-4 text-xs">
          {/* Section 1: Vulnerabilities */}
          <div className="space-y-3">
            <h3 className="font-bold text-aerova-cream uppercase tracking-wider text-[11px]">
              Vulnerability Flags
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-3 p-3 rounded-xl bg-aerova-card border border-aerova-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={localProfile.vulnerabilities.hasChildren}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      vulnerabilities: { ...localProfile.vulnerabilities, hasChildren: e.target.checked },
                    })
                  }
                  className="rounded accent-emerald-500"
                />
                <span className="text-aerova-cream font-medium">Children / Infants in Household</span>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-aerova-card border border-aerova-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={localProfile.vulnerabilities.hasElderly}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      vulnerabilities: { ...localProfile.vulnerabilities, hasElderly: e.target.checked },
                    })
                  }
                  className="rounded accent-emerald-500"
                />
                <span className="text-aerova-cream font-medium">Elderly Family Members</span>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-aerova-card border border-aerova-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={localProfile.vulnerabilities.hasRespiratorySensitive}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      vulnerabilities: { ...localProfile.vulnerabilities, hasRespiratorySensitive: e.target.checked },
                    })
                  }
                  className="rounded accent-emerald-500"
                />
                <span className="text-aerova-cream font-medium">Asthma / Chronic Respiratory Conditions</span>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-aerova-card border border-aerova-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={localProfile.vulnerabilities.hasCardiovascularSensitive}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      vulnerabilities: { ...localProfile.vulnerabilities, hasCardiovascularSensitive: e.target.checked },
                    })
                  }
                  className="rounded accent-emerald-500"
                />
                <span className="text-aerova-cream font-medium">Cardiovascular Sensitivity</span>
              </label>
            </div>
          </div>

          {/* Section 2: Home Environment */}
          <div className="space-y-3">
            <h3 className="font-bold text-aerova-cream uppercase tracking-wider text-[11px]">
              Home Setup &amp; Cooking
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hp-cooking" className="block text-aerova-muted mb-1">Cooking Setup</label>
                <select
                  id="hp-cooking"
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
                  className="w-full bg-aerova-card border border-aerova-border rounded-lg p-2 text-aerova-cream"
                >
                  <option value="lpg_gas">LPG / Piped Gas Stove</option>
                  <option value="electric_induction">Electric Induction / Ceramic</option>
                  <option value="traditional_stove">Traditional / Biomass / Chulha</option>
                  <option value="open_kitchen">Open Kitchen Concept</option>
                </select>
              </div>

              <div>
                <label htmlFor="hp-purifiers" className="block text-aerova-muted mb-1">Air Purifier Count</label>
                <input
                  id="hp-purifiers"
                  type="number"
                  min={0}
                  max={10}
                  value={localProfile.homeEnvironment.purifierCount}
                  onChange={(e) =>
                    setLocalProfile({
                      ...localProfile,
                      homeEnvironment: {
                        ...localProfile.homeEnvironment,
                        purifierCount: parseInt(e.target.value) || 0,
                        hasAirPurifier: (parseInt(e.target.value) || 0) > 0,
                      },
                    })
                  }
                  className="w-full bg-aerova-card border border-aerova-border rounded-lg p-2 text-aerova-cream"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Saved Locations */}
          <div className="space-y-3">
            <h3 className="font-bold text-aerova-cream uppercase tracking-wider text-[11px]">
              Saved Monitored Locations
            </h3>

            <div className="space-y-2">
              {localProfile.savedLocations.map((loc) => (
                <div key={loc.id} className="p-2.5 rounded-lg bg-aerova-card border border-aerova-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="font-semibold text-aerova-cream">{loc.name}</span>
                    <span className="text-[10px] text-aerova-muted font-mono">
                      ({loc.latitude.toFixed(2)}, {loc.longitude.toFixed(2)})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {localProfile.savedLocations.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${loc.name}`}
                        onClick={() => handleDeleteLocation(loc.id)}
                        className="text-rose-400 hover:text-rose-300 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Add Custom Location Bar */}
            <div className="p-3 rounded-xl bg-aerova-card border border-aerova-border space-y-2">
              <span className="text-xs font-semibold text-aerova-muted">Add New City / Coordinates</span>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  aria-label="City name"
                  maxLength={80}
                  placeholder="City Name (e.g. Pune)"
                  value={newCityName}
                  onChange={(e) => setNewCityName(e.target.value)}
                  className="sm:col-span-2 bg-aerova-surface border border-aerova-border rounded-lg p-2 text-aerova-cream"
                />
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="Latitude"
                  placeholder="Lat (e.g. 18.52)"
                  value={newCityLat}
                  onChange={(e) => setNewCityLat(e.target.value)}
                  className="bg-aerova-surface border border-aerova-border rounded-lg p-2 text-aerova-cream"
                />
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="Longitude"
                  placeholder="Lon (e.g. 73.85)"
                  value={newCityLon}
                  onChange={(e) => setNewCityLon(e.target.value)}
                  className="bg-aerova-surface border border-aerova-border rounded-lg p-2 text-aerova-cream"
                />
              </div>
              {locationError && (
                <div role="alert" className="p-2 rounded bg-rose-950/50 border border-rose-500/40 text-[11px] text-rose-300">
                  {locationError}
                </div>
              )}
              <button
                type="button"
                onClick={handleAddLocation}
                disabled={!newCityName || !newCityLat || !newCityLon}
                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold transition-colors flex items-center gap-1"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                <span>Add Location</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-aerova-border mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-aerova-muted hover:text-aerova-cream">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg shadow-glow-emerald transition-colors"
          >
            Save Changes
          </button>
        </div>
    </Modal>
  );
};
