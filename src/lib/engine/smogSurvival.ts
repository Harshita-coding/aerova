// Smog Survival Mode Logic
// Activates when outdoor PM2.5 > 120 µg/m³ or manually triggered by user.
// Delivers emergency shield directives, calm explanations, and actionable checklists.

import { SmogSurvivalPlan } from '@/types/recommendations';
import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';

export function evaluateSmogSurvivalPlan(
  airData: AirQualityPayload,
  profile?: HouseholdProfile,
  manualOverride: boolean = false
): SmogSurvivalPlan {
  const currentPm25 = airData.current.pollutants.pm2_5;
  const isHighPollution = currentPm25 >= 120;
  const isActive = isHighPollution || manualOverride;

  let severityLevel: 'moderate_warning' | 'elevated_hazard' | 'emergency_shield' = 'moderate_warning';
  if (currentPm25 >= 250) {
    severityLevel = 'emergency_shield';
  } else if (currentPm25 >= 120) {
    severityLevel = 'elevated_hazard';
  }

  const calmExplanation = 
    `Winter urban smog is driven by seasonal temperature inversion—a dense layer of warm air sitting atop cold ground air, trapping vehicular exhaust, dust, and cooking smoke like a physical lid. Panic and paralysis are unnecessary: while outdoor readings are elevated, proactive home sealing, proper N95 usage, and shifting activities to the mid-day dispersion window dramatically reduce your household's particulate exposure.`;

  const vitalDirectives = [
    {
      id: 'smog-1',
      title: 'Seal Perimeter Drafts & Windows',
      description: 'Keep all external windows firmly latched. Place rolled damp towels or draft-stoppers along exterior door sills to block smog infiltration.',
      priority: 'critical' as const,
      category: 'ventilation' as const,
      icon: 'Lock',
      why: 'Micro-drafts allow 60-80% of outdoor particulate matter to enter living spaces within 3 hours.',
      supportingData: `Current outdoor PM2.5: ${currentPm25} µg/m³.`,
      reconsiderCondition: 'Do not open windows until the afternoon solar window at 13:30.',
    },
    {
      id: 'smog-2',
      title: 'High-Filtration N95/FFP2 Respirator Seal',
      description: 'Cloth masks, surgical masks, and scarves do not filter sub-micron PM2.5 particles. Ensure a tight facial seal with an N95 or FFP2 respirator for any outdoor transit.',
      priority: 'critical' as const,
      category: 'masking' as const,
      icon: 'ShieldAlert',
      why: 'Facial gaps in loose masks cause 40-60% leakage, bypassing filter media.',
      supportingData: 'N95 filtration efficiency is >95% for 0.3 micron particulates when properly sealed.',
      reconsiderCondition: 'Replace mask if breathing resistance increases or elastic straps become loose.',
    },
    {
      id: 'smog-3',
      title: 'Zero Outdoor Cardio / Strenuous Workouts',
      description: 'Move all physical fitness inside. Do not jog, cycle, or play sports outdoors in current conditions.',
      priority: 'critical' as const,
      category: 'exercise' as const,
      icon: 'AlertTriangle',
      why: 'High-intensity exercise increases minute ventilation by 5-10x, drawing toxic particulates deep into alveolar tissue.',
      supportingData: 'Exercising in PM2.5 >150 µg/m³ can cause acute airway hyper-reactivity.',
      reconsiderCondition: 'Substitute with indoor bodyweight mobility and core routines.',
    },
    {
      id: 'smog-4',
      title: 'Wet-Mopping Protocol (Eliminate Dry Sweeping)',
      description: 'Use a damp mop with water to clean floors. Do not use dry brooms or feather dusters, which resuspend settled toxic fine dust.',
      priority: 'high' as const,
      category: 'purifier' as const,
      icon: 'Sparkle',
      why: 'Dry sweeping elevates indoor particulate counts by up to 200% for several hours.',
      supportingData: 'Wet mopping captures settled micro-particles safely without airborne dispersion.',
      reconsiderCondition: 'Perform damp mopping once or twice daily during smog episodes.',
    },
  ];

  const indoorAlternatives = [
    {
      outdoorActivity: 'Morning Road / Park Jog (45 mins)',
      indoorAlternative: 'Living room HIIT / Yoga / Stationary cycle with filtered air',
      exposureReductionPercent: 78,
    },
    {
      outdoorActivity: 'Children Evening Outdoor Playground Sports',
      indoorAlternative: 'Indoor obstacle circuit, board games, or building blocks',
      exposureReductionPercent: 85,
    },
    {
      outdoorActivity: 'Outdoor Market Shopping during Evening Rush',
      indoorAlternative: 'Mid-day 14:00 quick trip or organized home delivery',
      exposureReductionPercent: 62,
    },
    {
      outdoorActivity: 'Commute on Open Auto-rickshaw or Two-wheeler',
      indoorAlternative: 'Underground Metro or car with AC on Recirculation + N95 mask',
      exposureReductionPercent: 72,
    },
  ];

  const familyChecklist = [
    {
      targetGroup: 'Infants & Young Children',
      advice: 'Keep strollers indoors; stroller height matches vehicle tailpipe exhaust height. Never cover strollers with blankets (traps heat and stale air).',
    },
    {
      targetGroup: 'Asthmatics & Respiratory Vulnerable',
      advice: 'Check that preventative and rescue inhalers are well within expiry date. Keep pulse oximeter handy; monitor for wheezing or chest tightness.',
    },
    {
      targetGroup: 'Elderly Household Members',
      advice: 'Keep warm indoors. Cold air combined with particulate pollution causes airway constriction and elevated blood pressure.',
    },
    {
      targetGroup: 'Household Pets',
      advice: 'Shorten outdoor dog relief walks to under 8-10 minutes. Wipe down paws and coat with a damp cloth after coming inside.',
    },
  ];

  const nighttimePrep = [
    'Run the bedroom air purifier on High for 45 minutes before bedtime with the room door closed.',
    'Switch purifier to Silent/Night mode once in bed so continuous air exchange continues without acoustic disruption.',
    'Keep a glass of water on your bedside table; sip if dry throat or nocturnal coughing occurs.',
    'Ensure all window latches in the bedroom are firmly locked against overnight temperature inversion leakage.',
  ];

  return {
    isActive,
    triggerReason: isHighPollution 
      ? `Automated Trigger: Local PM2.5 (${currentPm25} µg/m³) has exceeded the 120 µg/m³ emergency shield threshold.`
      : 'Manual Activation: Smog Survival protocols are currently running on user override.',
    severityLevel,
    headline: severityLevel === 'emergency_shield'
      ? 'Level 3 Smog Shield: Severe Urban Pollution Emergency'
      : 'Level 2 Smog Shield: Elevated Urban Particulate Inversion',
    calmExplanation,
    vitalDirectives,
    indoorAlternatives,
    familyChecklist,
    nighttimePrep,
  };
}
