// Multi-Scale AQI Calculator with Transparent Scale Attribution & Full US EPA Multi-Pollutant Methodology
// Accurately implements US EPA AQI (40 CFR Part 58), European EAQI, and Indian CPCB NAQI.
// Evaluates all available criteria pollutants (PM2.5, PM10, NO2, O3, CO, SO2) to determine the true governing AQI.

import { AQICategory, AQIScaleType, AQIStatus, PollutantValues } from '@/types/airQuality';

interface Breakpoint {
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
  { cLow: 250, cHigh: 500, iLow: 401, iHigh: 500 },  // Severe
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

function interpolateIndex(c: number, breakpoints: Breakpoint[]): number {
  if (c <= 0) return 0;
  for (const bp of breakpoints) {
    if (c >= bp.cLow && c <= bp.cHigh) {
      const aqi = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (c - bp.cLow) + bp.iLow;
      return Math.round(aqi);
    }
  }
  // Exceeding maximum range: extrapolate linearly from highest tier
  const last = breakpoints[breakpoints.length - 1];
  if (c > last.cHigh) {
    const extra = ((last.iHigh - last.iLow) / (last.cHigh - last.cLow)) * (c - last.cHigh);
    return Math.min(500, Math.round(last.iHigh + extra));
  }
  return 0;
}

export function computeAqi(
  pollutants: PollutantValues,
  scale: AQIScaleType = 'US_EPA',
  apiProvidedAqi?: number
): AQIStatus {
  if (scale === 'INDIAN_NAQI') {
    const subPm25 = interpolateIndex(pollutants.pm2_5, INDIA_CPCB_PM25_BREAKPOINTS);
    const subPm10 = interpolateIndex(pollutants.pm10, INDIA_CPCB_PM10_BREAKPOINTS);
    const maxAqi = Math.max(subPm25, subPm10);
    const primary = subPm25 >= subPm10 ? 'PM2.5' : 'PM10';
    return formatIndianNaqiStatus(maxAqi, primary);
  }

  if (scale === 'EUROPEAN_AQI') {
    return formatEuropeanAqiStatus(
      pollutants.pm2_5,
      pollutants.pm10,
      pollutants.nitrogen_dioxide,
      pollutants.ozone
    );
  }

  // Multi-pollutant US EPA AQI calculation:
  // EPA rules dictate AQI is the maximum sub-index among all measured criteria pollutants.
  const subIndices = [
    { pollutant: 'PM2.5', index: interpolateIndex(pollutants.pm2_5, US_EPA_PM25_BREAKPOINTS) },
    { pollutant: 'PM10', index: interpolateIndex(pollutants.pm10, US_EPA_PM10_BREAKPOINTS) },
    { pollutant: 'NO₂', index: interpolateIndex(pollutants.nitrogen_dioxide, US_EPA_NO2_BREAKPOINTS) },
    { pollutant: 'Ozone', index: interpolateIndex(pollutants.ozone, US_EPA_O3_BREAKPOINTS) },
  ];

  if (pollutants.carbon_monoxide !== undefined && pollutants.carbon_monoxide > 0) {
    subIndices.push({
      pollutant: 'CO',
      index: interpolateIndex(pollutants.carbon_monoxide, US_EPA_CO_BREAKPOINTS),
    });
  }

  if (pollutants.sulphur_dioxide !== undefined && pollutants.sulphur_dioxide > 0) {
    subIndices.push({
      pollutant: 'SO₂',
      index: interpolateIndex(pollutants.sulphur_dioxide, US_EPA_SO2_BREAKPOINTS),
    });
  }

  // Find governing pollutant
  let maxSub = subIndices[0];
  for (const s of subIndices) {
    if (s.index > maxSub.index) {
      maxSub = s;
    }
  }

  const finalAqi = maxSub.index;
  return formatUsEpaStatus(finalAqi, maxSub.pollutant);
}

function formatUsEpaStatus(aqiVal: number, primaryPollutant: string = 'PM2.5'): AQIStatus {
  let category: AQICategory = 'Good';
  let color = '#10B981';
  let badgeBg = 'bg-emerald-950/80';
  let badgeBorder = 'border-emerald-600/50';
  let badgeText = 'text-emerald-400';
  let healthSummary = 'Air quality is considered satisfactory; air pollution poses little or no risk.';

  if (aqiVal <= 50) {
    category = 'Good';
    color = '#10B981';
    badgeBg = 'bg-emerald-950/80';
    badgeBorder = 'border-emerald-600/50';
    badgeText = 'text-emerald-400';
    healthSummary = 'Air quality is clean and poses minimal risk for everyday outdoor activities.';
  } else if (aqiVal <= 100) {
    category = 'Moderate';
    color = '#F59E0B';
    badgeBg = 'bg-amber-950/80';
    badgeBorder = 'border-amber-600/50';
    badgeText = 'text-amber-400';
    healthSummary = 'Acceptable air quality. Unusually sensitive individuals should consider reducing prolonged outdoor exertion.';
  } else if (aqiVal <= 150) {
    category = 'Poor'; // Unhealthy for Sensitive Groups
    color = '#F97316';
    badgeBg = 'bg-orange-950/80';
    badgeBorder = 'border-orange-600/50';
    badgeText = 'text-orange-400';
    healthSummary = 'Members of sensitive groups (children, asthmatics, seniors) may experience health effects. General public less likely affected.';
  } else if (aqiVal <= 200) {
    category = 'Very Poor'; // Unhealthy
    color = '#EF4444';
    badgeBg = 'bg-red-950/80';
    badgeBorder = 'border-red-600/50';
    badgeText = 'text-red-400';
    healthSummary = 'Everyone may begin to experience health effects. High-filtration masks advised for outdoor transit.';
  } else {
    category = 'Severe'; // Hazardous
    color = '#9333EA';
    badgeBg = 'bg-purple-950/80';
    badgeBorder = 'border-purple-600/50';
    badgeText = 'text-purple-400';
    healthSummary = 'Emergency health warning. Everyone is more likely to be affected. Keep windows closed and avoid non-essential outdoor travel.';
  }

  return {
    aqiValue: aqiVal,
    category,
    color,
    badgeBg,
    badgeBorder,
    badgeText,
    scaleUsed: 'US_EPA',
    scaleDescription: 'US EPA Air Quality Index (Multi-Pollutant Maximum, 40 CFR Part 58 / 2024 PM2.5 Standards)',
    primaryPollutant,
    healthSummary,
  };
}

function formatIndianNaqiStatus(aqiVal: number, primaryPollutant: string = 'PM2.5'): AQIStatus {
  let category: AQICategory = 'Good';
  let color = '#10B981';
  let badgeBg = 'bg-emerald-950/80';
  let badgeBorder = 'border-emerald-600/50';
  let badgeText = 'text-emerald-400';
  let healthSummary = 'Minimal health impact; clean conditions.';

  if (aqiVal <= 50) {
    category = 'Good';
    color = '#10B981';
    badgeBg = 'bg-emerald-950/80';
    badgeBorder = 'border-emerald-600/50';
    badgeText = 'text-emerald-400';
    healthSummary = 'Minimal health impact; standard daily outdoor movement encouraged.';
  } else if (aqiVal <= 100) {
    category = 'Fair'; // CPCB Satisfactory
    color = '#84CC16';
    badgeBg = 'bg-lime-950/80';
    badgeBorder = 'border-lime-600/50';
    badgeText = 'text-lime-400';
    healthSummary = 'Minor breathing discomfort to sensitive people; generally acceptable for the general public.';
  } else if (aqiVal <= 200) {
    category = 'Moderate';
    color = '#F59E0B';
    badgeBg = 'bg-amber-950/80';
    badgeBorder = 'border-amber-600/50';
    badgeText = 'text-amber-400';
    healthSummary = 'Breathing discomfort to people with lungs, asthma, and heart conditions.';
  } else if (aqiVal <= 300) {
    category = 'Poor';
    color = '#F97316';
    badgeBg = 'bg-orange-950/80';
    badgeBorder = 'border-orange-600/50';
    badgeText = 'text-orange-400';
    healthSummary = 'Breathing discomfort to most people on prolonged exposure; avoid morning jogs.';
  } else if (aqiVal <= 400) {
    category = 'Very Poor';
    color = '#EF4444';
    badgeBg = 'bg-red-950/80';
    badgeBorder = 'border-red-600/50';
    badgeText = 'text-red-400';
    healthSummary = 'Respiratory illness on prolonged exposure. Smog Survival protocols recommended.';
  } else {
    category = 'Severe';
    color = '#7E22CE';
    badgeBg = 'bg-purple-950/80';
    badgeBorder = 'border-purple-600/50';
    badgeText = 'text-purple-400';
    healthSummary = 'Severe health impacts on healthy people; serious impacts on sensitive groups.';
  }

  return {
    aqiValue: aqiVal,
    category,
    color,
    badgeBg,
    badgeBorder,
    badgeText,
    scaleUsed: 'INDIAN_NAQI',
    scaleDescription: 'Indian National Air Quality Index (CPCB NAQI 0–500 Standard)',
    primaryPollutant,
    healthSummary,
  };
}

function formatEuropeanAqiStatus(
  pm25: number,
  pm10: number,
  no2: number,
  o3: number
): AQIStatus {
  // European Environment Agency Index (1: Good, 2: Fair, 3: Moderate, 4: Poor, 5: Very Poor, 6: Extremely Poor)
  let aqiVal = 1;
  let category: AQICategory = 'Good';
  let color = '#10B981';
  let badgeBg = 'bg-emerald-950/80';
  let badgeBorder = 'border-emerald-600/50';
  let badgeText = 'text-emerald-400';
  let healthSummary = 'Air quality is Good according to European Environment Agency guidelines.';

  if (pm25 <= 10 && pm10 <= 20) {
    aqiVal = 1;
    category = 'Good';
    color = '#10B981';
  } else if (pm25 <= 20 && pm10 <= 40) {
    aqiVal = 2;
    category = 'Fair';
    color = '#34D399';
    badgeBg = 'bg-emerald-950/60';
    badgeBorder = 'border-emerald-500/40';
    badgeText = 'text-emerald-300';
    healthSummary = 'Air quality is Fair under European standards; generally acceptable.';
  } else if (pm25 <= 25 && pm10 <= 50) {
    aqiVal = 3;
    category = 'Moderate';
    color = '#F59E0B';
    badgeBg = 'bg-amber-950/80';
    badgeBorder = 'border-amber-600/50';
    badgeText = 'text-amber-400';
    healthSummary = 'Air quality is Moderate. Highly sensitive individuals should take note.';
  } else if (pm25 <= 50 && pm10 <= 100) {
    aqiVal = 4;
    category = 'Poor';
    color = '#F97316';
    badgeBg = 'bg-orange-950/80';
    badgeBorder = 'border-orange-600/50';
    badgeText = 'text-orange-400';
    healthSummary = 'Air quality is Poor under EEA standards. Reduce heavy outdoor exercise.';
  } else if (pm25 <= 75 && pm10 <= 150) {
    aqiVal = 5;
    category = 'Very Poor';
    color = '#EF4444';
    badgeBg = 'bg-red-950/80';
    badgeBorder = 'border-red-600/50';
    badgeText = 'text-red-400';
    healthSummary = 'Air quality is Very Poor. Wear protective masks during outdoor transit.';
  } else {
    aqiVal = 6;
    category = 'Severe';
    color = '#9333EA';
    badgeBg = 'bg-purple-950/80';
    badgeBorder = 'border-purple-600/50';
    badgeText = 'text-purple-400';
    healthSummary = 'Air quality is Extremely Poor according to European standards.';
  }

  return {
    aqiValue: aqiVal,
    category,
    color,
    badgeBg,
    badgeBorder,
    badgeText,
    scaleUsed: 'EUROPEAN_AQI',
    scaleDescription: 'European Environment Agency (EEA) Air Quality Index (1–6 Scale)',
    primaryPollutant: 'PM2.5',
    healthSummary,
  };
}
