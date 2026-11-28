'use client';

import React, { useMemo } from 'react';
import { BarChart3, Info, ExternalLink } from 'lucide-react';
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
import { AQI_METHOD_NOTE } from '@/lib/aqi/scales';
import { ScaleSelector } from '@/components/ui/ScaleSelector';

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
  const isSample = airData.dataSource.isDemoFallback;
  const chartData = useMemo(
    () => airData.hourly.map((h) => ({ time: h.hourLabel, pm25: h.pm2_5, pm10: h.pm10 })),
    [airData.hourly]
  );
  const pm25Values = airData.hourly.map((h) => h.pm2_5);
  const chartSummary = pm25Values.length
    ? `PM2.5 over the next ${pm25Values.length} hours: lowest ${Math.min(...pm25Values)}, highest ${Math.max(...pm25Values)} micrograms per cubic metre.`
    : 'No hourly data available.';
  const reported = (value: number | undefined): string => (value !== undefined ? `${value} µg/m³` : 'Not reported');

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
      value: reported(pollutants.nitrogen_dioxide),
      description: 'Combustion gas from vehicular exhaust, power plants, and gas stoves.',
      whoGuideline: '25 µg/m³ (24h)',
      severity: (pollutants.nitrogen_dioxide ?? 0) > 80 ? 'high' : 'low',
    },
    {
      name: 'O₃ (Surface Ozone)',
      value: reported(pollutants.ozone),
      description: 'Secondary pollutant formed when sunlight reacts with vehicular emissions.',
      whoGuideline: '100 µg/m³ (8h)',
      severity: (pollutants.ozone ?? 0) > 100 ? 'high' : 'low',
    },
    {
      name: 'CO (Carbon Monoxide)',
      value: reported(pollutants.carbon_monoxide),
      description: 'Colorless, odorless gas from incomplete fossil fuel or biomass combustion.',
      whoGuideline: '4,000 µg/m³ (24h)',
      severity: 'low',
    },
    {
      name: 'SO₂ (Sulphur Dioxide)',
      value: reported(pollutants.sulphur_dioxide),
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
              {isSample ? 'Simulated Sample Data' : 'Model Estimates (CAMS)'}
            </span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Pollutant inventory in µg/m³ and the next-24-hour forecast for {airData.location.name}.
            <span className="ml-2 font-mono text-[11px] text-emerald-400">
              ({airData.dataSource.observedAt ? `Observed ${airData.dataSource.observedAt}` : 'Latest hourly value'} • Fetched {airData.dataSource.retrievedAt}{airData.dataSource.timezone ? `, ${airData.dataSource.timezone} time` : ''})
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-aerova-muted">AQI Scale:</span>
          <ScaleSelector value={currentAqi.scaleUsed} onChange={onScaleChange} />
        </div>
      </div>

      {/* Transparent Scale Attribution Notice */}
      <div className="p-3.5 rounded-xl bg-aerova-surface border border-aerova-border flex items-start gap-3 text-xs text-aerova-muted">
        <Info className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <strong className="text-aerova-cream">Scale Identification Notice: </strong>
          You are currently viewing data calibrated to the <span className="text-emerald-300 font-semibold">{currentAqi.scaleDescription}</span>. 
          Different countries use distinct mathematical cut-offs. {AQI_METHOD_NOTE}
        </div>
      </div>

      {/* Hourly Trajectory Chart (Recharts) */}
      <div className="aerova-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <h2 className="text-sm font-bold text-aerova-cream uppercase tracking-wider">
              Next-24-Hour Particulate Forecast (PM2.5 vs PM10)
            </h2>
          </div>
          <span className="text-xs text-aerova-muted font-mono">Values in µg/m³</span>
        </div>

        <div role="img" aria-label={chartSummary} className="h-64 w-full pt-2">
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

      <table className="sr-only">
        <caption>Hourly PM2.5 and PM10 forecast in micrograms per cubic metre</caption>
        <thead>
          <tr><th scope="col">Hour</th><th scope="col">PM2.5</th><th scope="col">PM10</th></tr>
        </thead>
        <tbody>
          {chartData.map((row) => (
            <tr key={row.time}><th scope="row">{row.time}</th><td>{row.pm25}</td><td>{row.pm10}</td></tr>
          ))}
        </tbody>
      </table>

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
                }`} aria-hidden="true" />
                <span className="sr-only">{p.severity} concern relative to AEROVA thresholds</span>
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
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
        <p className="text-[11px] text-aerova-muted">
          {isSample ? (
            <span className="text-amber-400">* These values are simulated sample data, not measurements or a forecast for this location.</span>
          ) : (
            'Values are modelled estimates from the Copernicus Atmosphere Monitoring Service (CAMS), delivered by Open-Meteo. They describe regional air quality on a model grid and are not readings from a monitor at your exact address.'
          )}
        </p>
      </div>
    </div>
  );
};
