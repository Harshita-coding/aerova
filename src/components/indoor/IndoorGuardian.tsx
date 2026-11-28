'use client';

import React, { useState } from 'react';
import { Flame, Wind, Bed, CheckCircle2, Wrench, Info } from 'lucide-react';
import { ActionCheckbox } from '@/components/ui/ActionCheckbox';
import { HouseholdProfile } from '@/types/household';
import { 
  INDOOR_ROOM_CHECKLISTS, 
  DIY_BOX_FAN_GUIDE, 
  calculateRequiredCadr 
} from '@/lib/engine/indoorGuardian';

interface IndoorGuardianProps {
  profile: HouseholdProfile;
}

/** Average room size implied by the household profile, kept inside the calculator's slider range. */
function defaultRoomArea(profile: HouseholdProfile): number {
  const { estimatedFloorAreaSqFt, roomCount } = profile.homeEnvironment;
  const perRoom = Math.round(estimatedFloorAreaSqFt / Math.max(1, roomCount) / 10) * 10;
  return Math.min(1200, Math.max(80, perRoom));
}

export const IndoorGuardian: React.FC<IndoorGuardianProps> = ({ profile }) => {
  const [activeTab, setActiveTab] = useState<'checklists' | 'cadr' | 'diy'>('checklists');
  const [checkedItems, setCheckedItems] = useState<string[]>([]);

  // CADR Calculator state
  const [floorArea, setFloorArea] = useState<number>(() => defaultRoomArea(profile));
  const [ceilingHeight, setCeilingHeight] = useState<number>(9);
  const cadrResult = calculateRequiredCadr(floorArea, ceilingHeight, 4);

  const toggleItem = (id: string) => {
    setCheckedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl aerova-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-aerova-cream">Indoor Air Guardian</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-semibold">
              Home Shield
            </span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Practical steps that can help reduce indoor particulate exposure when the air outside is poor.
          </p>
        </div>

        {/* Sub-tabs */}
        <div role="group" aria-label="Indoor Guardian sections" className="flex flex-wrap p-1 rounded-xl bg-aerova-surface border border-aerova-border text-xs">
          <button
            type="button"
            aria-pressed={activeTab === 'checklists'}
            onClick={() => setActiveTab('checklists')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeTab === 'checklists' ? 'bg-emerald-700 text-white font-semibold' : 'text-aerova-muted hover:text-aerova-cream'
            }`}
          >
            Room Checklists
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'cadr'}
            onClick={() => setActiveTab('cadr')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeTab === 'cadr' ? 'bg-emerald-700 text-white font-semibold' : 'text-aerova-muted hover:text-aerova-cream'
            }`}
          >
            Purifier Sizing (CADR)
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'diy'}
            onClick={() => setActiveTab('diy')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeTab === 'diy' ? 'bg-emerald-700 text-white font-semibold' : 'text-aerova-muted hover:text-aerova-cream'
            }`}
          >
            DIY Box-Fan Air Cleaner
          </button>
        </div>
      </div>

      {/* Sensor Honesty Disclaimer */}
      <div className="p-3.5 rounded-xl bg-aerova-surface border border-aerova-border flex items-start gap-3 text-xs text-aerova-muted">
        <Info className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
        <div>
          <strong className="text-aerova-cream">Honest Sensor Protocol: </strong>
          AEROVA provides sizing calculations and operational guidance. It never displays indoor air measurements, because it has no indoor sensors.
        </div>
      </div>

      {/* Tab 1: Room Checklists */}
      {activeTab === 'checklists' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {INDOOR_ROOM_CHECKLISTS.map((room) => (
              <div key={room.id} className="aerova-card p-5 space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-aerova-border/50">
                  {room.id === 'kitchen' && <Flame className="w-4 h-4 text-orange-400" />}
                  {room.id === 'bedroom' && <Bed className="w-4 h-4 text-purple-400" />}
                  {room.id === 'living' && <Wind className="w-4 h-4 text-emerald-400" />}
                  <h2 className="text-sm font-bold text-aerova-cream">{room.name}</h2>
                </div>

                <div className="space-y-2.5">
                  {room.items.map((item) => {
                    const isChecked = checkedItems.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border transition-all ${
                          isChecked
                            ? 'bg-aerova-surface/30 border-aerova-border/30 opacity-70'
                            : 'bg-aerova-surface border-aerova-border hover:border-emerald-500/40'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <ActionCheckbox checked={isChecked} onToggle={() => toggleItem(item.id)} label={item.text} size="sm" />
                          <div className="space-y-1">
                            <span className={`text-xs font-semibold ${isChecked ? 'line-through text-aerova-muted' : 'text-aerova-cream'}`}>
                              {item.text}
                            </span>
                            <p className="text-[10px] text-aerova-muted leading-relaxed">
                              {item.why}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: CADR Purifier Sizing Calculator */}
      {activeTab === 'cadr' && (
        <div className="aerova-card p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-aerova-cream">
              Clean Air Delivery Rate (CADR) Sizing Calculator
            </h2>
            <p className="text-xs text-aerova-muted mt-1">
              An undersized purifier struggles to keep up when outdoor air leaks in. Estimate the cubic feet per minute (CFM) your room needs for about 4 complete air changes per hour. The starting room size comes from your household profile.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Input Controls */}
            <div className="space-y-4 p-4 rounded-xl bg-aerova-surface border border-aerova-border">
              <div>
                <div className="flex justify-between text-xs font-semibold text-aerova-cream mb-1">
                  <label htmlFor="cadr-area">Room Floor Area</label>
                  <span className="text-emerald-400 font-mono">{floorArea} sq ft</span>
                </div>
                <input
                  id="cadr-area"
                  type="range"
                  min={80}
                  max={1200}
                  step={10}
                  value={floorArea}
                  onChange={(e) => setFloorArea(parseInt(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <span className="text-[10px] text-aerova-muted">Typical bedroom: 150-250 sq ft | Living room: 350-600 sq ft</span>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-aerova-cream mb-1">
                  <label htmlFor="cadr-height">Ceiling Height</label>
                  <span className="text-emerald-400 font-mono">{ceilingHeight} ft</span>
                </div>
                <input
                  id="cadr-height"
                  type="range"
                  min={7}
                  max={14}
                  step={0.5}
                  value={ceilingHeight}
                  onChange={(e) => setCeilingHeight(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <span className="text-[10px] text-aerova-muted">Standard urban apartment ceiling: 9-10 ft</span>
              </div>
            </div>

            {/* Calculated Requirements */}
            <div className="space-y-4 p-4 rounded-xl bg-aerova-surface border border-aerova-border flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-xs font-semibold text-aerova-muted uppercase tracking-wider block">
                  Recommended Purifier Specifications
                </span>

                <div className="flex items-baseline gap-2">
                  <div className="text-4xl font-black text-emerald-400 font-mono">
                    {cadrResult.recommendedCadrCfm}
                  </div>
                  <div className="text-xs text-aerova-muted font-medium">
                    CFM (CADR) • ~{Math.round(cadrResult.recommendedCadrCfm * 1.7)} m³/h
                  </div>
                </div>

                <p className="text-xs text-aerova-muted leading-relaxed">
                  {cadrResult.guidance}
                </p>
              </div>

              <div className="pt-3 border-t border-aerova-border/50 text-[11px] text-emerald-300 bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-500/30">
                <strong>Rule of Thumb:</strong> When buying an air purifier, verify the manufacturer&apos;s CADR rating for smoke/particulate matter matches or exceeds this number.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: DIY Corsi-Rosenthal Box-Fan */}
      {activeTab === 'diy' && (
        <div className="aerova-card p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-aerova-cream">
              {DIY_BOX_FAN_GUIDE.title}
            </h2>
            <p className="text-xs text-aerova-muted mt-1 leading-relaxed">
              {DIY_BOX_FAN_GUIDE.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 rounded-xl bg-aerova-surface border border-aerova-border space-y-3">
              <div className="text-xs font-bold text-aerova-cream uppercase tracking-wider flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-emerald-400" />
                <span>Materials Needed</span>
              </div>
              <ul className="space-y-2 text-xs text-aerova-muted">
                {DIY_BOX_FAN_GUIDE.materials.map((mat, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-400">•</span>
                    <span>{mat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-aerova-surface border border-aerova-border space-y-3">
              <div className="text-xs font-bold text-aerova-cream uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Step-by-Step Assembly</span>
              </div>
              <ol className="space-y-2 text-xs text-aerova-muted">
                {DIY_BOX_FAN_GUIDE.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-bold text-emerald-400">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-300">
            <strong>What the evidence says: </strong>
            {DIY_BOX_FAN_GUIDE.scientificNotice}
          </div>
        </div>
      )}
    </div>
  );
};
