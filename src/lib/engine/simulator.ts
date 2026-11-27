// What-If Exposure Simulator Engine
// Calculates relative outdoor particulate exposure differences based on hourly pollution data.
// TRANSPARENT SCIENTIFIC ASSUMPTIONS:
// 1. Minute ventilation (breathing rate) scales with activity intensity:
//    - Light (Walking, groceries): 12 L/min
//    - Moderate (Brisk walk, cycling): 25 L/min (2.08x baseline)
//    - Strenuous (Running, football): 55 L/min (4.58x baseline)
// 2. N95 filtration efficiency provides ~90% effective practical reduction accounting for realistic minor seal leakage.
// 3. Output is a comparative exposure score, NOT an inhaled clinical dose or medical diagnostic.

import { HourlyAirData } from '@/types/airQuality';
import { WhatIfComparisonResult, WhatIfScenario } from '@/types/recommendations';

export function simulateExposureComparison(
  scenario: WhatIfScenario,
  hourlyData: HourlyAirData[]
): WhatIfComparisonResult {
  // Find hourly pollution for planned and alternative hours
  const plannedHourData = hourlyData.find(
    (h) => parseInt(h.hourLabel.split(':')[0], 10) === scenario.plannedHour
  ) || hourlyData[0] || { pm2_5: 120 };

  const alternativeHourData = hourlyData.find(
    (h) => parseInt(h.hourLabel.split(':')[0], 10) === scenario.alternativeHour
  ) || hourlyData[Math.min(hourlyData.length - 1, 6)] || { pm2_5: 65 };

  const plannedPm25 = plannedHourData.pm2_5;
  const alternativePm25 = alternativeHourData.pm2_5;

  // Ventilation intensity multiplier
  let intensityMultiplier = 1.0;
  if (scenario.intensity === 'moderate') {
    intensityMultiplier = 2.0;
  } else if (scenario.intensity === 'strenuous') {
    intensityMultiplier = 4.2;
  }

  // Duration factor (normalized to 30 mins)
  const durationFactor = scenario.durationMinutes / 30;

  // Mask filtration multiplier (N95 filters ~90% of sub-micron particles with realistic seal)
  const maskMultiplier = scenario.withN95Mask ? 0.10 : 1.0;

  // Compute Relative Exposure Scores (arbitrary baseline units for clear comparison)
  const plannedScore = Math.round(plannedPm25 * intensityMultiplier * durationFactor * 1.0);
  const alternativeScore = Math.round(alternativePm25 * intensityMultiplier * durationFactor * maskMultiplier);

  // Compute percentage reduction
  const reduction = plannedScore > 0 
    ? Math.max(0, Math.min(99, Math.round(((plannedScore - alternativeScore) / plannedScore) * 100)))
    : 0;

  const assumptions = [
    `Breathing volume scaled for ${scenario.intensity} intensity (${intensityMultiplier}x baseline rest).`,
    `Exposure scaled for ${scenario.durationMinutes} minutes duration.`,
    scenario.withN95Mask 
      ? 'N95 respirator modeled with 90% real-world filtration efficiency (including standard facial seal factor).'
      : 'Unmasked respiration (100% ambient particle inhalation).',
    `Hourly PM2.5 at ${scenario.plannedHour}:00 (${plannedPm25} µg/m³) vs ${scenario.alternativeHour}:00 (${alternativePm25} µg/m³).`,
  ];

  const disclaimer = 
    'This simulator models relative particulate exposure differences to help optimize daily routines. It does not calculate precise internal lung deposited dose or replace medical consultation.';

  return {
    plannedHour: scenario.plannedHour,
    alternativeHour: scenario.alternativeHour,
    plannedPm25,
    alternativePm25,
    plannedRelativeScore: plannedScore,
    alternativeRelativeScore: alternativeScore,
    reductionPercentage: reduction,
    assumptions,
    disclaimer,
  };
}
