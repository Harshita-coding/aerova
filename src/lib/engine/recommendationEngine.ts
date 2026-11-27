// Deterministic Recommendation Engine for AEROVA
// Pure rule-based business logic independent of external AI / LLMs.
// Dynamically driven by actual air-quality measurements, hourly forecasts, and household preferences.
// NEVER claims any outdoor activity is "completely safe" and NEVER provides medical prescriptions.

import { ActionItem, TimeBlockPlan } from '@/types/recommendations';
import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';

export interface RecommendationSummary {
  primaryBanner: {
    status: 'OPTIMAL' | 'CAUTION' | 'SHIELD_MODE';
    badge: string;
    headline: string;
    subhead: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
  };
  dailyBlocks: TimeBlockPlan[];
  quickActions: ActionItem[];
  vulnerabilityAlerts: string[];
}

export function generateDailyRecommendations(
  airData: AirQualityPayload,
  profile?: HouseholdProfile
): RecommendationSummary {
  const currentPm25 = airData.current.pollutants.pm2_5;
  const currentAqiVal = airData.current.aqi.aqiValue;
  const cleanestWindow = airData.cleanAirWindows[0];
  const cleanWindowStart = cleanestWindow?.startHour || '13:00';
  const cleanWindowEnd = cleanestWindow?.endHour || '16:00';
  const cleanWindowDisplay = cleanestWindow?.displayRange || `${cleanWindowStart} – ${cleanWindowEnd}`;

  const isSensitive = 
    profile?.vulnerabilities.hasChildren ||
    profile?.vulnerabilities.hasElderly ||
    profile?.vulnerabilities.hasRespiratorySensitive ||
    profile?.vulnerabilities.hasCardiovascularSensitive;

  // Sensitive households experience lowered risk thresholds (~25% lower)
  const effectiveThresholdMultiplier = isSensitive ? 0.75 : 1.0;

  let status: 'OPTIMAL' | 'CAUTION' | 'SHIELD_MODE' = 'OPTIMAL';
  let badge = 'Lower-Pollution Window';
  let headline = 'Relatively Favorable Ambient Conditions';
  let subhead = `Ambient PM2.5 is currently ${currentPm25} µg/m³. Favorable conditions for standard daily routines and cross-ventilation.`;
  let bgClass = 'bg-emerald-950/40';
  let textClass = 'text-emerald-300';
  let borderClass = 'border-emerald-600/40';

  if (currentPm25 > 120 * effectiveThresholdMultiplier) {
    status = 'SHIELD_MODE';
    badge = 'Smog Shield Active';
    headline = 'Elevated Particulate Smog — Activate Shield Protocols';
    subhead = `Significant ambient PM2.5 detected (${currentPm25} µg/m³). Shift high-intensity workouts indoors and keep exterior windows sealed.`;
    bgClass = 'bg-rose-950/40';
    textClass = 'text-rose-300';
    borderClass = 'border-rose-600/40';
  } else if (currentPm25 > 45 * effectiveThresholdMultiplier) {
    status = 'CAUTION';
    badge = 'Moderate Caution';
    headline = 'Moderate Particulate Load — Plan Outdoor Timing';
    subhead = `Ambient PM2.5 is elevated (${currentPm25} µg/m³). Schedule outdoor errands during the lower-pollution window (${cleanWindowDisplay}).`;
    bgClass = 'bg-amber-950/40';
    textClass = 'text-amber-300';
    borderClass = 'border-amber-600/50';
  }

  // Vulnerability alerts tailored to household composition
  const vulnerabilityAlerts: string[] = [];
  if (profile?.vulnerabilities.hasChildren && currentPm25 > 50) {
    vulnerabilityAlerts.push(
      `Child Exposure Alert: Ambient PM2.5 is ${currentPm25} µg/m³. Children inhale more air per kg of body weight; replace outdoor playground sports with indoor activities today.`
    );
  }
  if (profile?.vulnerabilities.hasRespiratorySensitive && currentPm25 > 40) {
    vulnerabilityAlerts.push(
      `Respiratory Sensitivity Notice: Elevated particulates trigger airway hyper-reactivity. Ensure rescue inhalers are readily accessible and keep indoor filtration running.`
    );
  }
  if (profile?.vulnerabilities.hasElderly && currentPm25 > 60) {
    vulnerabilityAlerts.push(
      `Elderly Care Directive: Cold morning smog constricts micro-vascular blood vessels. Replace early morning outdoor walks with gentle indoor mobility.`
    );
  }
  if (profile?.vulnerabilities.hasCardiovascularSensitive && currentPm25 > 80) {
    vulnerabilityAlerts.push(
      `Cardiovascular Caution: Sub-micron PM2.5 promotes systemic vascular inflammation. Avoid strenuous physical exertion until pollution levels abate.`
    );
  }

  // Quick Action Items dynamically parameterized with actual readings & preferences
  const quickActions: ActionItem[] = [
    {
      id: 'qa-masking',
      title: currentPm25 > 90 ? 'Wear High-Filtration N95 / FFP2 Outdoors' : 'Masking Optional for General Public',
      description: currentPm25 > 90 
        ? `Cloth and surgical masks do not filter fine PM2.5. With current levels at ${currentPm25} µg/m³, use a snug-fitting N95/FFP2 respirator for outdoor transit exceeding 15 minutes.`
        : `Ambient PM2.5 (${currentPm25} µg/m³) is manageable for healthy adults without specialized respirators for short errands.`,
      priority: currentPm25 > 120 ? 'critical' : currentPm25 > 60 ? 'high' : 'recommended',
      category: 'masking',
      icon: 'Shield',
      why: 'PM2.5 particles penetrate deep into alveoli and enter the bloodstream.',
      supportingData: `Current PM2.5: ${currentPm25} µg/m³ (WHO 24-hr guideline: 15 µg/m³).`,
      reconsiderCondition: 'If PM2.5 drops below 30 µg/m³, respirators may be relaxed for general population.',
    },
    {
      id: 'qa-ventilation',
      title: currentPm25 > 120 
        ? `Keep Windows Closed — Await Lower-Pollution Window (${cleanWindowStart})`
        : 'Relatively Better 15–20 Min Airing Window',
      description: currentPm25 > 120
        ? `Ground-level temperature inversion currently traps heavy surface smoke. Delay room ventilation until the lower-pollution window (${cleanWindowDisplay}).`
        : 'Open opposite windows for 15-20 minutes to cross-ventilate and purge indoor CO2 and moisture.',
      priority: currentPm25 > 120 ? 'critical' : 'recommended',
      category: 'ventilation',
      icon: 'Wind',
      why: 'Ventilating during thermal inversions draws concentrated street smog directly into living spaces.',
      supportingData: `Lower-pollution window calculated for: ${cleanWindowDisplay} (forecast avg: ${cleanestWindow?.avgPm25 ?? 40} µg/m³).`,
      reconsiderCondition: 'Reconsider if wind speed increases significantly, accelerating surface dispersion.',
    },
    {
      id: 'qa-purifier',
      title: profile?.homeEnvironment.hasAirPurifier 
        ? 'Run Living Area Air Purifier on Medium/Auto' 
        : 'Create a Low-Cost Indoor Clean Zone',
      description: profile?.homeEnvironment.hasAirPurifier
        ? `Close internal room doors to isolate living spaces. Run HEPA filtration to maintain indoor PM2.5 under 25 µg/m³.`
        : 'Use damp mopping instead of dry brooms to avoid dust resuspension. Place rolled damp towels under exterior doors.',
      priority: currentPm25 > 100 ? 'high' : 'recommended',
      category: 'purifier',
      icon: 'Sparkles',
      why: 'Without active barriers, indoor particulate counts reach 60-80% of outdoor street levels within 3 hours.',
      supportingData: `Room clean air target: 3-4 air changes per hour (ACH).`,
      reconsiderCondition: 'If ambient PM2.5 drops below 25 µg/m³, natural ventilation can supplement active filtration.',
    },
    {
      id: 'qa-commute',
      title: profile?.commuteHabits.primaryMode === 'auto_rickshaw_two_wheeler'
        ? 'High Roadway Commute Exposure: Wear Fitted N95'
        : 'Commute Cabin: Set AC to Internal Recirculation',
      description: profile?.commuteHabits.primaryMode === 'auto_rickshaw_two_wheeler'
        ? `Open-air two-wheeler and auto transit exposes passengers directly to tailpipe exhaust. Wear an N95 mask for your ${profile.commuteHabits.typicalDurationMinutes || 30}-min commute.`
        : 'Avoid pulling raw road exhaust into the vehicle cabin. Recirculation reduces in-cabin PM2.5 by up to 75% within 8 minutes.',
      priority: currentPm25 > 80 ? 'high' : 'recommended',
      category: 'commute',
      icon: 'Navigation',
      why: 'Roadway particulate concentration is 2-4x higher than ambient city background levels.',
      supportingData: `Primary commute: ${profile?.commuteHabits.primaryMode?.replace(/_/g, ' ') || 'standard transit'}.`,
      reconsiderCondition: 'Switch recirculation off briefly every 30 minutes on long trips to prevent carbon dioxide buildup.',
    },
  ];

  // Dynamically compute average forecast PM2.5 for each time period from actual hourly data
  const getPeriodForecastPm25 = (startH: number, endH: number): number => {
    if (!airData.hourly || airData.hourly.length === 0) return currentPm25;
    const matching = airData.hourly.filter((h) => {
      const hr = parseInt(h.hourLabel.split(':')[0], 10);
      return startH <= endH ? hr >= startH && hr <= endH : hr >= startH || hr <= endH;
    });
    if (matching.length === 0) return currentPm25;
    return Math.round((matching.reduce((acc, h) => acc + h.pm2_5, 0) / matching.length) * 10) / 10;
  };

  const morningForecastPm25 = getPeriodForecastPm25(6, 11);
  const afternoonForecastPm25 = getPeriodForecastPm25(12, 16);
  const eveningForecastPm25 = getPeriodForecastPm25(17, 21);
  const nightForecastPm25 = getPeriodForecastPm25(22, 5);

  const dailyBlocks: TimeBlockPlan[] = [
    {
      period: 'morning',
      label: 'Morning Window',
      timeRange: '06:00 – 11:00',
      expectedAqiCategory: morningForecastPm25 > 120 ? 'Severe / Inversion Peak' : morningForecastPm25 > 60 ? 'Poor' : 'Moderate',
      expectedPm25: morningForecastPm25,
      summary: `Atmospheric cold layer traps ground vehicular and cooking emissions. Forecast average: ${morningForecastPm25} µg/m³ PM2.5. Avoid strenuous outdoor cardio.`,
      actions: [
        {
          id: 'm-1',
          title: 'Indoor Aerobic Alternative',
          description: 'Do bodyweight circuits, yoga, or indoor mobility routines instead of outdoor road running.',
          priority: morningForecastPm25 > 80 ? 'high' : 'recommended',
          category: 'exercise',
          icon: 'Activity',
          why: 'Deep breathing during outdoor cardio increases deep lung particulate deposition by up to 400%.',
          supportingData: `Forecasted morning average: ${morningForecastPm25} µg/m³.`,
          reconsiderCondition: 'Only proceed outdoors if local station readings drop below 40 µg/m³.',
        },
        {
          id: 'm-2',
          title: 'Keep External Doors & Windows Sealed',
          description: 'Seal bedroom and front door drafts. Use a door sweep or damp towel at exterior thresholds.',
          priority: 'high',
          category: 'ventilation',
          icon: 'DoorClosed',
          why: 'Prevents the morning peak pollution plume from settling inside living quarters.',
          supportingData: 'Morning ambient readings are typically among the highest of the 24-hour cycle.',
          reconsiderCondition: `Wait for the lower-pollution afternoon window (${cleanWindowDisplay}).`,
        },
      ],
    },
    {
      period: 'afternoon',
      label: 'Afternoon Window',
      timeRange: '12:00 – 16:30',
      expectedAqiCategory: afternoonForecastPm25 > 120 ? 'Elevated / Valley' : afternoonForecastPm25 > 60 ? 'Moderate' : 'Fair',
      expectedPm25: afternoonForecastPm25,
      summary: `Solar convective warming expands the atmospheric boundary layer. Forecast average: ${afternoonForecastPm25} µg/m³ PM2.5. Best relative window for essential chores.`,
      actions: [
        {
          id: 'a-1',
          title: '20-Minute Lower-Pollution Ventilation Window',
          description: `Open opposite windows for 15-20 minutes during ${cleanWindowDisplay} to cross-ventilate and exhaust indoor CO2 and cooking odors.`,
          priority: 'recommended',
          category: 'ventilation',
          icon: 'Wind',
          why: 'Afternoon thermal mixing offers the relatively lowest outdoor particulate concentration of the day.',
          supportingData: `Calculated lower-pollution window: ${cleanWindowDisplay} (forecast avg: ${cleanestWindow?.avgPm25 ?? afternoonForecastPm25} µg/m³).`,
          reconsiderCondition: 'If strong dust gusts occur, keep windows latched.',
        },
        {
          id: 'a-2',
          title: 'Essential Outdoor Errands & Transit',
          description: 'Schedule market visits, school pick-ups, and groceries during this mid-day window.',
          priority: 'recommended',
          category: 'commute',
          icon: 'ShoppingBag',
          why: 'Reduces cumulative daily inhalation exposure compared to morning or late evening transit.',
          supportingData: `Forecast afternoon PM2.5 (${afternoonForecastPm25} µg/m³) is significantly lower than morning (${morningForecastPm25} µg/m³).`,
          reconsiderCondition: 'Ensure N95 is worn if roadside traffic is congested.',
        },
      ],
    },
    {
      period: 'evening',
      label: 'Evening Window',
      timeRange: '17:00 – 21:00',
      expectedAqiCategory: eveningForecastPm25 > 120 ? 'Severe / Traffic Wave' : 'Poor',
      expectedPm25: eveningForecastPm25,
      summary: `Sunset cooling re-compresses surface air as rush-hour vehicle exhaust and commercial cooking peak. Forecast average: ${eveningForecastPm25} µg/m³ PM2.5.`,
      actions: [
        {
          id: 'e-1',
          title: 'Kitchen Exhaust Cooking Protocol',
          description: profile?.homeEnvironment.hasKitchenExhaust
            ? 'Turn kitchen exhaust on 2 minutes before frying or cooking, and run for 5 minutes after.'
            : 'Open a cross-ventilation window in the kitchen away from living rooms during cooking.',
          priority: 'high',
          category: 'cooking',
          icon: 'Flame',
          why: 'High-heat oil frying produces volatile organic compounds and indoor PM2.5 spikes exceeding 250 µg/m³.',
          supportingData: `Cooking setup: ${profile?.homeEnvironment.cookingArrangement || 'gas stove'}.`,
          reconsiderCondition: 'Always applicable when cooking with oils or open flame.',
        },
        {
          id: 'e-2',
          title: profile?.vulnerabilities.hasChildren ? 'Children Play Indoors' : 'Avoid Evening Roadside Exertion',
          description: profile?.vulnerabilities.hasChildren
            ? 'Engage children with indoor games or activities instead of open-ground evening sports.'
            : 'Avoid running or walking alongside congested roadways during evening rush hour.',
          priority: eveningForecastPm25 > 90 ? 'critical' : 'recommended',
          category: 'exercise',
          icon: 'Users',
          why: 'Evening traffic emissions coincide with rapid boundary layer contraction.',
          supportingData: `Evening forecast average: ${eveningForecastPm25} µg/m³.`,
          reconsiderCondition: 'Move outdoors only if visiting indoor air-filtered sports facilities.',
        },
      ],
    },
    {
      period: 'night',
      label: 'Night & Sleep Prep',
      timeRange: '21:30 – 06:00',
      expectedAqiCategory: nightForecastPm25 > 120 ? 'Elevated Night Smog' : 'Moderate',
      expectedPm25: nightForecastPm25,
      summary: `Stagnant overnight air allows particulates to settle. Forecast average: ${nightForecastPm25} µg/m³ PM2.5. Prepare bedroom for restorative recovery.`,
      actions: [
        {
          id: 'n-1',
          title: 'Bedroom Air Pre-Scrub Protocol',
          description: profile?.homeEnvironment.hasAirPurifier
            ? 'Run bedroom air purifier on High/Turbo for 45 minutes before sleep with door closed, then set to Quiet/Night mode.'
            : 'Wipe bedroom surfaces with a damp cloth and ensure window latches are tight.',
          priority: 'high',
          category: 'sleep',
          icon: 'Moon',
          why: 'Purging bedroom air before sleeping ensures 7-8 hours of continuous cellular respiratory rest.',
          supportingData: `Night forecast average: ${nightForecastPm25} µg/m³.`,
          reconsiderCondition: 'Maintain closed bedroom door against corridor drafts.',
        },
        {
          id: 'n-2',
          title: 'Hydration & Saline Rinse',
          description: 'Stay hydrated with warm fluids. A mild saline gargle helps clear coarse trapped pollutants.',
          priority: 'recommended',
          category: 'hydration',
          icon: 'Droplets',
          why: 'Supports mucosal ciliary clearance in upper respiratory passages.',
          supportingData: 'Mucous membranes capture coarse inhalable particulates.',
          reconsiderCondition: 'Always use boiled or sterile cooled water for any nasal rinse.',
        },
      ],
    },
  ];

  return {
    primaryBanner: {
      status,
      badge,
      headline,
      subhead,
      bgClass,
      textClass,
      borderClass,
    },
    dailyBlocks,
    quickActions,
    vulnerabilityAlerts,
  };
}
