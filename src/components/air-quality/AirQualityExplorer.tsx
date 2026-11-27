'use client';

import React from 'react';
import { 
  BarChart3, 
  Info, 
  ExternalLink, 
  Calendar, 
  Clock, 
  Wind,
  Shield,
  Activity
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { AirQualityPayload, AQIScaleType } from '@/types/airQuality';

interface AirQualityExplorerProps {
  airData: AirQualityPayload;
  onScaleChange: (scale: AQIScaleType) => void;
}

export const AirQualityExplorer: React.FC<AirQualityExplorerProps> = ({
  airData,
  onScaleChange,
}) => {
  const currentAqi = airData.current.aqi;
  const pollutants = airData.current.pollutants;

  // Chart data formatting
  const chartData = airData.hourly.map((h) => ({
    time: h.hourLabel,
    pm25: h.pm2_5,
    pm10: h.pm10,
    no2: h.nitrogen_dioxide,
    aqi: h.computedAqi,
  }));

  const pollutantCards = [
    {
      name: 'PM2.5 (Fine Particles)',
      value: `${pollutants.pm2_5} µg/m³`,
      description: 'Particles <2.5 micrometers. Can bypass nasal hairs and enter the bloodstream.',
      whoGuideline: '15 µg/m³ (24h)',
      severity: pollutants.pm2_5 > 120 ? 'high' : pollutants.pm2_5 > 35 ? 'moderate' : 'low',
    },
    {
      name: 'PM10 (Coarse Dust)',
      value: `${pollutants.pm10} µg/m³`,
      description: 'Road dust, construction debris, pollen, and coarse particulate matter.',
      whoGuideline: '45 µg/m³ (24h)',
      severity: pollutants.pm10 > 150 ? 'high' : pollutants.pm10 > 50 ? 'moderate' : 'low',
    },
    {
      name: 'NO₂ (Nitrogen Dioxide)',
      value: `${pollutants.nitrogen_dioxide} µg/m³`,
      description: 'Combustion gas from vehicular exhaust, power plants, and gas stoves.',
      whoGuideline: '25 µg/m³ (24h)',
      severity: pollutants.nitrogen_dioxide > 80 ? 'high' : 'low',
    },
    {
      name: 'O₃ (Surface Ozone)',
      value: `${pollutants.ozone} µg/m³`,
      description: 'Secondary pollutant formed when sunlight reacts with vehicular emissions.',
      whoGuideline: '100 µg/m³ (8h)',
      severity: pollutants.ozone > 100 ? 'high' : 'low',
    },
    {
      name: 'CO (Carbon Monoxide)',
      value: pollutants.carbon_monoxide !== undefined && pollutants.carbon_monoxide > 0 
        ? `${pollutants.carbon_monoxide} µg/m³` 
        : 'Not Reported',
      description: 'Colorless, odorless gas from incomplete fossil fuel or biomass combustion.',
      whoGuideline: '4,000 µg/m³ (24h)',
      severity: 'low',
    },
    {
      name: 'SO₂ (Sulphur Dioxide)',
      value: pollutants.sulphur_dioxide !== undefined && pollutants.sulphur_dioxide > 0 
        ? `${pollutants.sulphur_dioxide} µg/m³` 
        : 'Not Reported',
      description: 'Formed from burning coal and diesel; causes airway inflammation.',
      whoGuideline: '40 µg/m³ (24h)',
      severity: 'low',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Scale Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl aerova-card">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-aerova-cream">Air Quality Explorer</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-mono">
              Live Station Models
            </span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Complete physical pollutant inventory in µg/m³ and 24-hour atmospheric trajectory for {airData.location.name}.
            <span className="ml-2 font-mono text-[11px] text-emerald-400">
              (Observed: {airData.dataSource.observedAt || 'Current'} • Sync: {airData.dataSource.retrievedAt})
            </span>
          </p>
        </div>

        {/* AQI Scale Switcher (Transparent attribution, never mislabeled) */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-aerova-muted">AQI Scale:</span>
          <div className="flex p-1 rounded-xl bg-aerova-surface border border-aerova-border text-xs">
            <button
              onClick={() => onScaleChange('US_EPA')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                currentAqi.scaleUsed === 'US_EPA'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'text-aerova-muted hover:text-aerova-cream'
              }`}
            >
              US EPA (0-500)
            </button>
            <button
              onClick={() => onScaleChange('INDIAN_NAQI')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                currentAqi.scaleUsed === 'INDIAN_NAQI'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'text-aerova-muted hover:text-aerova-cream'
              }`}
            >
              Indian NAQI (CPCB)
            </button>
            <button
              onClick={() => onScaleChange('EUROPEAN_AQI')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                currentAqi.scaleUsed === 'EUROPEAN_AQI'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'text-aerova-muted hover:text-aerova-cream'
              }`}
            >
              European EAQI
            </button>
          </div>
        </div>
      </div>

      {/* Transparent Scale Attribution Notice */}
      <div className="p-3.5 rounded-xl bg-aerova-surface border border-aerova-border flex items-start gap-3 text-xs text-aerova-muted">
        <Info className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
        <div>
          <strong className="text-aerova-cream">Scale Identification Notice: </strong>
          You are currently viewing data calibrated to the <span className="text-emerald-300 font-semibold">{currentAqi.scaleDescription}</span>. 
          Different countries use distinct mathematical cut-offs. AEROVA never converts or mislabels international standards without explicit indication.
        </div>
      </div>

      {/* Hourly Trajectory Chart (Recharts) */}
      <div className="aerova-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
              24-Hour Particulate Concentration Curve (PM2.5 vs PM10)
            </h2>
          </div>
          <span className="text-xs text-aerova-muted font-mono">Values in µg/m³</span>
        </div>

        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="pm25Gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="pm10Gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#14B8A6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#204239" opacity={0.5} />
              <XAxis dataKey="time" stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#11221D', 
                  borderColor: '#204239', 
                  borderRadius: '0.75rem', 
                  fontSize: '12px',
                  color: '#F8FAF8'
                }} 
              />
              <Area 
                type="monotone" 
                dataKey="pm25" 
                name="PM2.5 (Fine)" 
                stroke="#10B981" 
                strokeWidth={2} 
                fillOpacity={1} 
                fill="url(#pm25Gradient)" 
              />
              <Area 
                type="monotone" 
                dataKey="pm10" 
                name="PM10 (Coarse)" 
                stroke="#14B8A6" 
                strokeWidth={1.5} 
                fillOpacity={1} 
                fill="url(#pm10Gradient)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Six Pollutant Breakdown Cards */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
          Individual Pollutant Breakdown
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pollutantCards.map((p, idx) => (
            <div key={idx} className="aerova-card p-4 space-y-2 aerova-card-hover">
              <div className="flex items-start justify-between">
                <span className="text-xs font-semibold text-aerova-cream">{p.name}</span>
                <span className={`w-2 h-2 rounded-full ${
                  p.severity === 'high' ? 'bg-rose-500' : p.severity === 'moderate' ? 'bg-amber-500' : 'bg-emerald-500'
                }`} />
              </div>

              <div className="text-2xl font-black text-aerova-cream tracking-tight font-mono">
                {p.value}
              </div>

              <p className="text-[11px] text-aerova-muted leading-relaxed">
                {p.description}
              </p>

              <div className="pt-2 border-t border-aerova-border/40 flex justify-between text-[10px] text-aerova-muted">
                <span>WHO Reference:</span>
                <span className="font-semibold text-emerald-400">{p.whoGuideline}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Data Source & Authenticity Attribution Footer */}
      <div className="p-4 rounded-xl bg-aerova-surface border border-aerova-border space-y-2 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-aerova-cream">Primary Data Provider:</span>
            <span className="text-emerald-400">{airData.dataSource.provider}</span>
          </div>
          <a
            href={airData.dataSource.attributionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-400 hover:underline flex items-center gap-1"
          >
            <span>Open-Meteo Documentation</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <p className="text-[11px] text-aerova-muted">
          {airData.dataSource.isDemoFallback ? (
            <span className="text-amber-400">
              * Note: Live API is currently operating in Realistic Diurnal Simulation Mode (fallback demonstration dataset).
            </span>
          ) : (
            'Live atmospheric readings retrieved via Copernicus European Earth Observation Program and regional ground station calibrations.'
          )}
        </p>
      </div>
    </div>
  );
};
