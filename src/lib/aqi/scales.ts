// Multi-Scale AQI Calculator with transparent scale attribution.
//
// - US EPA AQI: maximum sub-index over every reported criteria pollutant.
// - Indian CPCB NAQI: PM2.5 / PM10 sub-indices only (the gases are not used here).
// - European EAQI: worst level over every reported pollutant (PM2.5, PM10, NO2, O3, SO2).
//
// Simplification (shown to users via AQI_METHOD_NOTE): the official indices are defined on
// specific averaging periods (e.g. 24-hour PM). AEROVA applies the same breakpoints to the
// hourly concentrations returned by the provider, so values are indicative, not regulatory.

import { AQICategory, AQIScaleType, AQIStatus, PollutantValues } from '@/types/airQuality';

export interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

// US EPA PM2.5 Breakpoints (µg/m³) - 2024 Revised Standard
const US_EPA_PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0.0, cHigh: 9.0, iLow: 0, iHigh: 50 },         // Good
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },      // Moderate
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },    // Unhealthy for Sensitive Groups
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },   // Unhealthy
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },  // Very Unhealthy
  { cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 400 },  // Hazardous
  { cLow: 325.5, cHigh: 500.4, iLow: 401, iHigh: 500 },  // Hazardous+
];

// US EPA PM10 Breakpoints (µg/m³) - 24-hr Standard
const US_EPA_PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 504, iLow: 301, iHigh: 400 },
  { cLow: 505, cHigh: 604, iLow: 401, iHigh: 500 },
];

// US EPA Nitrogen Dioxide (NO2) Breakpoints (µg/m³) - 1-hr Standard
const US_EPA_NO2_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 100, iLow: 0, iHigh: 50 },
  { cLow: 101, cHigh: 188, iLow: 51, iHigh: 100 },
  { cLow: 189, cHigh: 677, iLow: 101, iHigh: 150 },
  { cLow: 678, cHigh: 1221, iLow: 151, iHigh: 200 },
  { cLow: 1222, cHigh: 2349, iLow: 201, iHigh: 300 },
];

// US EPA Ozone (O3) Breakpoints (µg/m³) - 8-hr Standard
const US_EPA_O3_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 108, iLow: 0, iHigh: 50 },
  { cLow: 109, cHigh: 140, iLow: 51, iHigh: 100 },
  { cLow: 141, cHigh: 170, iLow: 101, iHigh: 150 },
  { cLow: 171, cHigh: 210, iLow: 151, iHigh: 200 },
  { cLow: 211, cHigh: 400, iLow: 201, iHigh: 300 },
];

// US EPA Carbon Monoxide (CO) Breakpoints (µg/m³)
const US_EPA_CO_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 5000, iLow: 0, iHigh: 50 },
  { cLow: 5001, cHigh: 10800, iLow: 51, iHigh: 100 },
  { cLow: 10801, cHigh: 14200, iLow: 101, iHigh: 150 },
  { cLow: 14201, cHigh: 17600, iLow: 151, iHigh: 200 },
];

// US EPA Sulphur Dioxide (SO2) Breakpoints (µg/m³)
const US_EPA_SO2_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 90, iLow: 0, iHigh: 50 },
  { cLow: 91, cHigh: 196, iLow: 51, iHigh: 100 },
  { cLow: 197, cHigh: 485, iLow: 101, iHigh: 150 },
  { cLow: 486, cHigh: 797, iLow: 151, iHigh: 200 },
];

// Indian CPCB National AQI (NAQI) PM2.5 Breakpoints (µg/m³) - Official 24-hr standard
const INDIA_CPCB_PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },        // Good
  { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },     // Satisfactory
  { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },    // Moderate
  { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },   // Poor
  { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },  // Very Poor
  { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },  // Severe
];

// Indian CPCB PM10 Breakpoints (µg/m³)
const INDIA_CPCB_PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
  { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
  { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
  { cLow: 431, cHigh: 500, iLow: 401, iHigh: 500 },
];


export const AQI_METHOD_NOTE =
  'AEROVA applies each index’s breakpoints to hourly concentrations from the data provider. ' +
  'Official indices use specific averaging periods, so treat values as indicative rather than regulatory.';

/**
 * Linear interpolation of a concentration onto an index using the breakpoint table.
 * Published tables leave small gaps between bands (e.g. 30 → 31 µg/m³) because they assume
 * truncated concentrations; real data is not truncated, so values inside a gap are
 * interpolated continuously between the neighbouring bands instead of falling through to 0.
 */
export function interpolateIndex(c: number, breakpoints: Breakpoint[]): number {
  if (!Number.isFinite(c) || c <= 0) return 0;

  for (let i = 0; i < breakpoints.length; i++) {
    const bp = breakpoints[i];
    if (c <= bp.cHigh) {
      if (c >= bp.cLow || i === 0) {
        const slope = (bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow);
        return Math.round(slope * (Math.max(c, bp.cLow) - bp.cLow) + bp.iLow);
      }
      // c sits in the gap between the previous band's top and this band's bottom
      const prev = breakpoints[i - 1];
      const fraction = (c - prev.cHigh) / (bp.cLow - prev.cHigh);
      return Math.round(prev.iHigh + fraction * (bp.iLow - prev.iHigh));
    }
  }

  // Beyond the top of the table: extrapolate linearly from the highest band, capped at 500.
  const last = breakpoints[breakpoints.length - 1];
  const slope = (last.iHigh - last.iLow) / (last.cHigh - last.cLow);
  return Math.min(500, Math.round(last.iHigh + slope * (c - last.cHigh)));
}

// ---------------------------------------------------------------------------
// Presentation: one style per category instead of copy-pasted blocks per scale.
// (Class names are written out in full so Tailwind can see them.)
// ---------------------------------------------------------------------------

interface CategoryStyle {
  color: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
}

const STYLES: Record<AQICategory | 'FairEmerald', CategoryStyle> = {
  Good: { color: '#10B981', badgeBg: 'bg-emerald-950/80', badgeBorder: 'border-emerald-600/50', badgeText: 'text-emerald-400' },
  Fair: { color: '#84CC16', badgeBg: 'bg-lime-950/80', badgeBorder: 'border-lime-600/50', badgeText: 'text-lime-400' },
  FairEmerald: { color: '#34D399', badgeBg: 'bg-emerald-950/60', badgeBorder: 'border-emerald-500/40', badgeText: 'text-emerald-300' },
  Moderate: { color: '#F59E0B', badgeBg: 'bg-amber-950/80', badgeBorder: 'border-amber-600/50', badgeText: 'text-amber-400' },
  Poor: { color: '#F97316', badgeBg: 'bg-orange-950/80', badgeBorder: 'border-orange-600/50', badgeText: 'text-orange-400' },
  'Very Poor': { color: '#EF4444', badgeBg: 'bg-red-950/80', badgeBorder: 'border-red-600/50', badgeText: 'text-red-400' },
  Severe: { color: '#9333EA', badgeBg: 'bg-purple-950/80', badgeBorder: 'border-purple-600/50', badgeText: 'text-purple-400' },
};

interface CategoryInfo {
  category: AQICategory;
  healthSummary: string;
  style?: keyof typeof STYLES;
}

function usCategory(aqi: number): CategoryInfo {
  if (aqi <= 50) return { category: 'Good', healthSummary: 'Air quality is clean and poses minimal risk for everyday outdoor activities.' };
  if (aqi <= 100) return { category: 'Moderate', healthSummary: 'Acceptable air quality. Unusually sensitive individuals should consider reducing prolonged outdoor exertion.' };
  // US EPA "Unhealthy for Sensitive Groups"
  if (aqi <= 150) return { category: 'Poor', healthSummary: 'Members of sensitive groups (children, asthmatics, seniors) may experience health effects. General public less likely affected.' };
  // US EPA "Unhealthy"
  if (aqi <= 200) return { category: 'Very Poor', healthSummary: 'Everyone may begin to experience health effects. High-filtration masks advised for outdoor transit.' };
  // US EPA "Very Unhealthy" and "Hazardous"
  return { category: 'Severe', healthSummary: 'Emergency health warning. Everyone is more likely to be affected. Keep windows closed and avoid non-essential outdoor travel.' };
}

function indianCategory(aqi: number): CategoryInfo {
  if (aqi <= 50) return { category: 'Good', healthSummary: 'Minimal health impact; standard daily outdoor movement encouraged.' };
  // CPCB "Satisfactory"
  if (aqi <= 100) return { category: 'Fair', healthSummary: 'Minor breathing discomfort to sensitive people; generally acceptable for the general public.' };
  if (aqi <= 200) return { category: 'Moderate', healthSummary: 'Breathing discomfort to people with lungs, asthma, and heart conditions.' };
  if (aqi <= 300) return { category: 'Poor', healthSummary: 'Breathing discomfort to most people on prolonged exposure; avoid morning jogs.' };
  if (aqi <= 400) return { category: 'Very Poor', healthSummary: 'Respiratory illness on prolonged exposure. Smog Survival protocols recommended.' };
  return { category: 'Severe', healthSummary: 'Severe health impacts on healthy people; serious impacts on sensitive groups.' };
}

// European Environment Agency index: level 1 (Good) … 6 (Extremely Poor)
const EU_LEVELS: Array<{ category: AQICategory; style: keyof typeof STYLES; healthSummary: string }> = [
  { category: 'Good', style: 'Good', healthSummary: 'Air quality is Good according to European Environment Agency guidelines.' },
  { category: 'Fair', style: 'FairEmerald', healthSummary: 'Air quality is Fair under European standards; generally acceptable.' },
  { category: 'Moderate', style: 'Moderate', healthSummary: 'Air quality is Moderate. Highly sensitive individuals should take note.' },
  { category: 'Poor', style: 'Poor', healthSummary: 'Air quality is Poor under EEA standards. Reduce heavy outdoor exercise.' },
  { category: 'Very Poor', style: 'Very Poor', healthSummary: 'Air quality is Very Poor. Wear protective masks during outdoor transit.' },
  { category: 'Severe', style: 'Severe', healthSummary: 'Air quality is Extremely Poor according to European standards.' },
];

// Upper bound (µg/m³) of EAQI levels 1–5; anything above is level 6.
const EU_THRESHOLDS: Record<'PM2.5' | 'PM10' | 'NO₂' | 'O₃' | 'SO₂', number[]> = {
  'PM2.5': [10, 20, 25, 50, 75],
  PM10: [20, 40, 50, 100, 150],
  'NO₂': [40, 90, 120, 230, 340],
  'O₃': [50, 100, 130, 240, 380],
  'SO₂': [100, 200, 350, 500, 750],
};

function euLevel(value: number, thresholds: number[]): number {
  const idx = thresholds.findIndex((limit) => value <= limit);
  return idx === -1 ? 6 : idx + 1;
}

const SCALE_DESCRIPTIONS: Record<AQIScaleType, string> = {
  US_EPA: 'US EPA Air Quality Index (Multi-Pollutant Maximum, 40 CFR Part 58 / 2024 PM2.5 Standards)',
  INDIAN_NAQI: 'Indian National Air Quality Index (CPCB NAQI 0–500, PM2.5 and PM10 sub-indices)',
  EUROPEAN_AQI: 'European Environment Agency (EEA) Air Quality Index (1–6 Scale, worst of PM2.5, PM10, NO₂, O₃, SO₂)',
};

function buildStatus(
  aqiValue: number,
  scale: AQIScaleType,
  primaryPollutant: string,
  info: CategoryInfo
): AQIStatus {
  const style = STYLES[info.style ?? info.category];
  return {
    aqiValue,
    category: info.category,
    ...style,
    scaleUsed: scale,
    scaleDescription: SCALE_DESCRIPTIONS[scale],
    primaryPollutant,
    healthSummary: info.healthSummary,
  };
}

interface SubIndex {
  pollutant: string;
  index: number;
}

function governing(subIndices: SubIndex[]): SubIndex {
  return subIndices.reduce((max, s) => (s.index > max.index ? s : max), subIndices[0]);
}

export function computeAqi(pollutants: PollutantValues, scale: AQIScaleType = 'US_EPA'): AQIStatus {
  if (scale === 'INDIAN_NAQI') {
    const top = governing([
      { pollutant: 'PM2.5', index: interpolateIndex(pollutants.pm2_5, INDIA_CPCB_PM25_BREAKPOINTS) },
      { pollutant: 'PM10', index: interpolateIndex(pollutants.pm10, INDIA_CPCB_PM10_BREAKPOINTS) },
    ]);
    return buildStatus(top.index, scale, top.pollutant, indianCategory(top.index));
  }

  if (scale === 'EUROPEAN_AQI') {
    const levels: SubIndex[] = [
      { pollutant: 'PM2.5', index: euLevel(pollutants.pm2_5, EU_THRESHOLDS['PM2.5']) },
      { pollutant: 'PM10', index: euLevel(pollutants.pm10, EU_THRESHOLDS.PM10) },
    ];
    if (pollutants.nitrogen_dioxide !== undefined) {
      levels.push({ pollutant: 'NO₂', index: euLevel(pollutants.nitrogen_dioxide, EU_THRESHOLDS['NO₂']) });
    }
    if (pollutants.ozone !== undefined) {
      levels.push({ pollutant: 'O₃', index: euLevel(pollutants.ozone, EU_THRESHOLDS['O₃']) });
    }
    if (pollutants.sulphur_dioxide !== undefined) {
      levels.push({ pollutant: 'SO₂', index: euLevel(pollutants.sulphur_dioxide, EU_THRESHOLDS['SO₂']) });
    }
    const top = governing(levels);
    const info = EU_LEVELS[top.index - 1];
    return buildStatus(top.index, scale, top.pollutant, info);
  }

  // US EPA: AQI is the maximum sub-index among all *reported* criteria pollutants.
  const subIndices: SubIndex[] = [
    { pollutant: 'PM2.5', index: interpolateIndex(pollutants.pm2_5, US_EPA_PM25_BREAKPOINTS) },
    { pollutant: 'PM10', index: interpolateIndex(pollutants.pm10, US_EPA_PM10_BREAKPOINTS) },
  ];
  if (pollutants.nitrogen_dioxide !== undefined) {
    subIndices.push({ pollutant: 'NO₂', index: interpolateIndex(pollutants.nitrogen_dioxide, US_EPA_NO2_BREAKPOINTS) });
  }
  if (pollutants.ozone !== undefined) {
    subIndices.push({ pollutant: 'Ozone', index: interpolateIndex(pollutants.ozone, US_EPA_O3_BREAKPOINTS) });
  }
  if (pollutants.carbon_monoxide !== undefined) {
    subIndices.push({ pollutant: 'CO', index: interpolateIndex(pollutants.carbon_monoxide, US_EPA_CO_BREAKPOINTS) });
  }
  if (pollutants.sulphur_dioxide !== undefined) {
    subIndices.push({ pollutant: 'SO₂', index: interpolateIndex(pollutants.sulphur_dioxide, US_EPA_SO2_BREAKPOINTS) });
  }
  const top = governing(subIndices);
  return buildStatus(top.index, scale, top.pollutant, usCategory(top.index));
}
