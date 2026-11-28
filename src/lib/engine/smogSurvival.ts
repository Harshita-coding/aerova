// Smog Survival Mode logic.
// Activates automatically when outdoor PM2.5 reaches the household's shield threshold
// (see thresholds.ts) or when the user turns it on manually.
//
// Content rules are the same as the recommendation engine: numbers come from the data, general
// statements are hedged, and nothing here is medical advice.

import { ActionItem, SmogSurvivalPlan } from '@/types/recommendations';
import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';
import { EMERGENCY_PM25, getShieldThreshold } from './thresholds';

interface FamilyEntry {
  targetGroup: string;
  advice: string;
  appliesTo: (profile?: HouseholdProfile) => boolean;
}

const FAMILY_CHECKLIST: FamilyEntry[] = [
  {
    targetGroup: 'Infants & Young Children',
    advice:
      'Young children breathe closer to road level and take in more air for their size. Keep outdoor time short, avoid walking beside heavy traffic, and never cover a stroller with a blanket (it traps heat and stale air).',
    appliesTo: (p) => Boolean(p?.vulnerabilities.hasChildren),
  },
  {
    targetGroup: 'Asthmatics & Respiratory Vulnerable',
    advice:
      'Follow your clinician’s asthma action plan, keep prescribed inhalers in date and within reach, and seek medical care if wheezing or chest tightness persists or worsens.',
    appliesTo: (p) => Boolean(p?.vulnerabilities.hasRespiratorySensitive),
  },
  {
    targetGroup: 'Elderly Household Members',
    advice:
      'Older adults and people with heart or lung conditions can be more sensitive to pollution. Stay warm indoors, favor gentle movement, and contact a clinician about concerning symptoms.',
    appliesTo: (p) => Boolean(p?.vulnerabilities.hasElderly || p?.vulnerabilities.hasCardiovascularSensitive),
  },
  {
    targetGroup: 'Household Pets',
    advice:
      'Keep outdoor walks short while PM2.5 is high, and wipe paws and coat with a damp cloth when you come back inside.',
    appliesTo: (p) => Boolean(p?.members.some((m) => m.role === 'pet')),
  },
];

function lowestForecastNote(airData: AirQualityPayload): string | undefined {
  const { hourly } = airData;
  if (hourly.length === 0) return undefined;
  const best = hourly.reduce((min, h) => (h.pm2_5 < min.pm2_5 ? h : min), hourly[0]);
  const now = airData.current.pollutants.pm2_5;
  if (best.pm2_5 >= now) return undefined;
  return `Forecast PM2.5 is lowest around ${best.hourLabel} (${best.pm2_5} µg/m³) compared with ${now} µg/m³ now.`;
}

export function evaluateSmogSurvivalPlan(
  airData: AirQualityPayload,
  profile?: HouseholdProfile,
  manualOverride: boolean = false
): SmogSurvivalPlan {
  const currentPm25 = airData.current.pollutants.pm2_5;
  const shieldThreshold = getShieldThreshold(profile);
  const isHighPollution = currentPm25 >= shieldThreshold;
  const isActive = isHighPollution || manualOverride;

  const severityLevel: SmogSurvivalPlan['severityLevel'] =
    currentPm25 >= EMERGENCY_PM25 ? 'emergency_shield' : isHighPollution ? 'elevated_hazard' : 'moderate_warning';

  const window = airData.cleanAirWindows[0];
  const windowText = window ? window.displayRange : null;

  const calmExplanation =
    'Winter smog episodes often coincide with a temperature inversion: cooler air near the ground sits beneath a warmer layer and holds vehicle exhaust, dust and smoke close to the surface. ' +
    'AEROVA has no wind or inversion data for your location, so this is general background rather than a diagnosis of today’s conditions. ' +
    'Panic is not necessary: closing gaps in your home, using a well-fitted N95 outdoors and shifting activities to the lower-pollution window all help reduce your household’s exposure.';

  const vitalDirectives: ActionItem[] = [
    {
      id: 'smog-1',
      title: 'Seal Perimeter Drafts & Windows',
      description:
        'Keep external windows latched. Rolled damp towels or draft-stoppers along exterior door sills can reduce infiltration of outdoor air.',
      priority: 'critical',
      category: 'ventilation',
      icon: 'Lock',
      why: 'Outdoor particles enter through gaps and open windows, so indoor levels often follow outdoor levels without filtration.',
      supportingData: `Current outdoor PM2.5: ${currentPm25} µg/m³ (shield threshold for your household: ${shieldThreshold} µg/m³).`,
      reconsiderCondition: windowText
        ? `Air rooms briefly during the lower-pollution window (${windowText}) if readings allow.`
        : 'Reopen windows only after PM2.5 readings improve.',
    },
    {
      id: 'smog-2',
      title: 'High-Filtration N95/FFP2 Respirator Seal',
      description:
        'Cloth masks, surgical masks and scarves filter fine PM2.5 poorly. Use an N95 or FFP2 respirator with a tight facial seal for any outdoor transit.',
      priority: 'critical',
      category: 'masking',
      icon: 'ShieldAlert',
      why: 'Gaps around the edges of a loose mask let unfiltered air bypass the filter material.',
      supportingData:
        'N95 respirators are certified to filter at least 95 % of 0.3 µm test particles. Real-world protection depends on fit.',
      reconsiderCondition: 'Replace the respirator if breathing resistance rises or the straps loosen.',
    },
    {
      id: 'smog-3',
      title: 'Move Strenuous Workouts Indoors',
      description: 'Do vigorous exercise indoors. Avoid jogging, cycling or team sports outdoors while PM2.5 is this high.',
      priority: 'critical',
      category: 'exercise',
      icon: 'AlertTriangle',
      why: 'Hard exercise multiplies how much air you breathe, so you take in more particles during polluted episodes.',
      supportingData: 'Exercise during high-PM2.5 episodes can aggravate airway symptoms, especially for people with asthma.',
      reconsiderCondition: 'Substitute indoor bodyweight, mobility or core routines.',
    },
    {
      id: 'smog-4',
      title: 'Wet-Mopping Protocol (Avoid Dry Sweeping)',
      description:
        'Use a damp mop on floors. Avoid dry brooms and feather dusters, which put settled fine dust back into the air.',
      priority: 'high',
      category: 'purifier',
      icon: 'Sparkle',
      why: 'Dry sweeping resuspends settled dust into the air you breathe.',
      supportingData: 'Damp cleaning keeps settled particles on the cloth rather than airborne.',
      reconsiderCondition: 'Damp-mop once or twice daily during smog episodes.',
    },
  ];

  const indoorAlternatives: SmogSurvivalPlan['indoorAlternatives'] = [
    {
      outdoorActivity: 'Morning Road / Park Jog (45 mins)',
      indoorAlternative: 'Living room HIIT, yoga or a stationary bike',
      rationale: 'Keeps your raised breathing rate out of polluted outdoor air. Indoor air quality still depends on your home and filtration.',
    },
    {
      outdoorActivity: 'Children Evening Outdoor Playground Sports',
      indoorAlternative: 'Indoor obstacle circuit, board games or building blocks',
      rationale: 'Children breathe more air for their body size, so shifting active play indoors avoids a larger relative exposure.',
    },
    {
      outdoorActivity: 'Outdoor Market Shopping during Evening Rush',
      indoorAlternative: 'A short trip in a lower-pollution hour, or home delivery',
      rationale: 'Choosing a lower-PM2.5 hour or skipping the trip reduces time spent in the most polluted air.',
      forecastNote: lowestForecastNote(airData),
    },
    {
      outdoorActivity: 'Commute on Open Auto-rickshaw or Two-wheeler',
      indoorAlternative: 'Metro, or a car with AC on recirculation plus a fitted N95',
      rationale: 'Enclosed transport and a well-fitted respirator both reduce direct exposure to roadside exhaust.',
    },
  ];

  // Groups that match this household come first; the rest stay available for reference.
  const familyChecklist = [...FAMILY_CHECKLIST]
    .sort((a, b) => Number(b.appliesTo(profile)) - Number(a.appliesTo(profile)))
    .map(({ targetGroup, advice }) => ({ targetGroup, advice }));

  const nighttimePrep = [
    'Run the bedroom air purifier on a high setting for about 30–45 minutes before bedtime with the door closed.',
    'Switch the purifier to its quiet or night mode once you are in bed so filtration continues without noise.',
    'Keep a glass of water by the bed in case of a dry throat or night-time cough.',
    'Make sure bedroom window latches are firmly closed overnight.',
  ];

  const triggerReason = isHighPollution
    ? `Automated Trigger: Local PM2.5 (${currentPm25} µg/m³) has reached your household’s ${shieldThreshold} µg/m³ shield threshold.`
    : manualOverride
    ? 'Manual Activation: Smog Survival protocols are running on your override.'
    : `Standby: PM2.5 (${currentPm25} µg/m³) is below your household’s ${shieldThreshold} µg/m³ shield threshold. Use the manual shield to preview the full protocol.`;

  const headline = !isActive
    ? 'Smog Shield on Standby'
    : severityLevel === 'emergency_shield'
    ? 'Level 3 Smog Shield: Severe Urban Pollution Emergency'
    : isHighPollution
    ? 'Level 2 Smog Shield: Elevated Urban Particulate Levels'
    : 'Smog Shield (Manual): Precautionary Mode';

  return {
    isActive,
    triggerReason,
    severityLevel,
    headline,
    calmExplanation,
    vitalDirectives,
    indoorAlternatives,
    familyChecklist,
    nighttimePrep,
  };
}
