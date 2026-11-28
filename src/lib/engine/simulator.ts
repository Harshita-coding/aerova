// What-If Exposure Simulator Engine
// Compares *relative* outdoor particulate exposure between two time slots using the hourly
// PM2.5 forecast.
//
// Transparent, simplified assumptions (also returned to the UI):
//  1. Breathing rate is scaled by intensity: light 1.0x, moderate 2.0x, strenuous 4.2x relative
//     to light activity. These are rounded, illustrative multipliers, not measured values.
//  2. Exposure scales linearly with duration (normalised to 30 minutes).
//  3. An N95/FFP2 respirator is modelled as removing 90 % of inhaled particles (allowing for
//     imperfect fit). The mask is applied to the *alternative* plan only, so the comparison reads
//     "original plan, unmasked" vs "alternative plan, with your selected protection".
//  4. The output is a relative score for comparing plans. It is not an inhaled dose and not
//     medical advice.
//
// If the forecast does not contain one of the requested hours, no result is produced:
// the simulator never substitutes made-up PM2.5 values.

import { HourlyAirData } from '@/types/airQuality';
import { WhatIfComparisonResult, WhatIfScenario } from '@/types/recommendations';

export const INTENSITY_MULTIPLIER: Record<WhatIfScenario['intensity'], number> = {
  light: 1.0,
  moderate: 2.0,
  strenuous: 4.2,
};

export const N95_PASS_THROUGH = 0.1;

export const SIMULATOR_DISCLAIMER =
  'This simulator models relative particulate exposure differences to help optimize daily routines. It does not calculate precise internal lung deposited dose or replace medical consultation.';

/** The first forecast entry whose clock hour matches (the series covers 24 consecutive hours). */
export function findForecastHour(hourly: HourlyAirData[], hour: number): HourlyAirData | undefined {
  return hourly.find((h) => parseInt(h.hourLabel.split(':')[0], 10) === hour);
}

export function simulateExposureComparison(
  scenario: WhatIfScenario,
  hourlyData: HourlyAirData[]
): WhatIfComparisonResult | null {
  const planned = findForecastHour(hourlyData, scenario.plannedHour);
  const alternative = findForecastHour(hourlyData, scenario.alternativeHour);
  if (!planned || !alternative) return null;

  const intensityMultiplier = INTENSITY_MULTIPLIER[scenario.intensity];
  const durationFactor = scenario.durationMinutes / 30;
  const maskMultiplier = scenario.withN95Mask ? N95_PASS_THROUGH : 1;

  const plannedScore = Math.round(planned.pm2_5 * intensityMultiplier * durationFactor);
  const alternativeScore = Math.round(alternative.pm2_5 * intensityMultiplier * durationFactor * maskMultiplier);

  const change =
    plannedScore > 0 ? Math.round(((alternativeScore - plannedScore) / plannedScore) * 100) : 0;
  const reduction = Math.max(0, Math.min(99, -change));

  const assumptions = [
    `Breathing volume scaled for ${scenario.intensity} intensity (${intensityMultiplier}x light activity; simplified illustrative multiplier).`,
    `Exposure scaled for ${scenario.durationMinutes} minutes duration.`,
    scenario.withN95Mask
      ? 'An N95/FFP2 respirator is modelled as removing 90 % of particles and is applied to the alternative plan only.'
      : 'No respirator modelled: all ambient particles are assumed inhaled in both plans.',
    `Forecast PM2.5 at ${planned.hourLabel} (${planned.pm2_5} µg/m³) vs ${alternative.hourLabel} (${alternative.pm2_5} µg/m³).`,
  ];

  return {
    plannedHour: scenario.plannedHour,
    alternativeHour: scenario.alternativeHour,
    plannedPm25: planned.pm2_5,
    alternativePm25: alternative.pm2_5,
    plannedRelativeScore: plannedScore,
    alternativeRelativeScore: alternativeScore,
    reductionPercentage: reduction,
    changePercentage: change,
    assumptions,
    disclaimer: SIMULATOR_DISCLAIMER,
  };
}
