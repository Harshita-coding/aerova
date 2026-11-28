// Deterministic Recommendation Engine for AEROVA.
// Pure rule-based logic, independent of any LLM, driven by the supplied measurements, the hourly
// forecast and the household profile.
//
// Content rules:
//  - Numbers shown to the user come from the data (or are labelled as AEROVA guidance thresholds).
//  - General statements are phrased as general knowledge ("often", "can"), never as measured fact
//    about the user's location, and never as specific unsourced statistics.
//  - No activity is ever described as "completely safe" and nothing here is medical advice.

import { ActionItem, TimeBlockPlan, TimeOfDay } from '@/types/recommendations';
import { AirQualityPayload, HourlyAirData } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';
import {
  WHO_PM25_24H_GUIDELINE,
  describePm25Level,
  getCautionThreshold,
  getShieldThreshold,
} from './thresholds';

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

interface PeriodDefinition {
  period: TimeOfDay;
  label: string;
  timeRange: string;
  startHour: number;
  endHour: number; // inclusive; may wrap past midnight when endHour < startHour
}

const PERIODS: PeriodDefinition[] = [
  { period: 'morning', label: 'Morning Window', timeRange: '06:00 – 11:00', startHour: 6, endHour: 11 },
  { period: 'afternoon', label: 'Afternoon Window', timeRange: '12:00 – 16:30', startHour: 12, endHour: 16 },
  { period: 'evening', label: 'Evening Window', timeRange: '17:00 – 21:00', startHour: 17, endHour: 21 },
  { period: 'night', label: 'Night & Sleep Prep', timeRange: '21:30 – 06:00', startHour: 22, endHour: 5 },
];

interface PeriodStats {
  pm25: number | null;
  /** True when the matching forecast hours fall on the day after the first forecast hour. */
  isNextDay: boolean;
}

function hourOf(h: HourlyAirData): number {
  return parseInt(h.hourLabel.split(':')[0], 10);
}

function periodStats(hourly: HourlyAirData[], def: PeriodDefinition): PeriodStats {
  const matching = hourly.filter((h) => {
    const hr = hourOf(h);
    return def.startHour <= def.endHour ? hr >= def.startHour && hr <= def.endHour : hr >= def.startHour || hr <= def.endHour;
  });
  if (matching.length === 0) return { pm25: null, isNextDay: false };
  const mean = matching.reduce((sum, h) => sum + h.pm2_5, 0) / matching.length;
  const firstDate = hourly[0]?.time.slice(0, 10);
  return {
    pm25: Math.round(mean * 10) / 10,
    isNextDay: Boolean(firstDate) && matching[0].time.slice(0, 10) !== firstDate,
  };
}

const fmt = (pm25: number | null): string => (pm25 === null ? 'unavailable' : `${pm25} µg/m³`);

export function generateDailyRecommendations(
  airData: AirQualityPayload,
  profile?: HouseholdProfile
): RecommendationSummary {
  const currentPm25 = airData.current.pollutants.pm2_5;
  const cleanestWindow = airData.cleanAirWindows[0];
  const isSample = airData.dataSource.isDemoFallback;

  // When no window exists we say so; we never substitute a default time of day.
  const windowText = cleanestWindow ? cleanestWindow.displayRange : null;
  const windowOrFallback = windowText ?? 'the lowest-PM2.5 hours in the forecast';

  const shieldThreshold = getShieldThreshold(profile);
  const cautionThreshold = getCautionThreshold(profile);
  const samplePrefix = isSample ? 'Simulated sample data: ' : '';

  let status: RecommendationSummary['primaryBanner']['status'] = 'OPTIMAL';
  let badge = 'Lower-Pollution Window';
  let headline = 'Relatively Favorable Ambient Conditions';
  let subhead = `${samplePrefix}Ambient PM2.5 is currently ${currentPm25} µg/m³ (WHO 24-hour guideline: ${WHO_PM25_24H_GUIDELINE} µg/m³). Conditions suit most routine activities; consider cross-ventilating rooms.`;
  let bgClass = 'bg-emerald-950/40';
  let textClass = 'text-emerald-300';
  let borderClass = 'border-emerald-600/40';

  if (currentPm25 >= shieldThreshold) {
    status = 'SHIELD_MODE';
    badge = 'Smog Shield Active';
    headline = 'Elevated Particulate Smog — Activate Shield Protocols';
    subhead = `${samplePrefix}Significant ambient PM2.5 detected (${currentPm25} µg/m³, above your ${shieldThreshold} µg/m³ shield threshold). Shift high-intensity workouts indoors and keep exterior windows closed.`;
    bgClass = 'bg-rose-950/40';
    textClass = 'text-rose-300';
    borderClass = 'border-rose-600/40';
  } else if (currentPm25 >= cautionThreshold) {
    status = 'CAUTION';
    badge = 'Moderate Caution';
    headline = 'Moderate Particulate Load — Plan Outdoor Timing';
    subhead = `${samplePrefix}Ambient PM2.5 is elevated (${currentPm25} µg/m³). Schedule outdoor errands for ${windowOrFallback}.`;
    bgClass = 'bg-amber-950/40';
    textClass = 'text-amber-300';
    borderClass = 'border-amber-600/50';
  }

  const vulnerabilityAlerts: string[] = [];
  const v = profile?.vulnerabilities;
  if (v?.hasChildren && currentPm25 > 50) {
    vulnerabilityAlerts.push(
      `Child Exposure Alert: Ambient PM2.5 is ${currentPm25} µg/m³. Children breathe more air relative to their body weight, so favor indoor play over outdoor playground sports today.`
    );
  }
  if (v?.hasRespiratorySensitive && currentPm25 > 40) {
    vulnerabilityAlerts.push(
      'Respiratory Sensitivity Notice: Elevated particulates can aggravate asthma and other airway conditions. Keep your prescribed medication and your clinician’s action plan within reach, and keep indoor filtration running.'
    );
  }
  if (v?.hasElderly && currentPm25 > 60) {
    vulnerabilityAlerts.push(
      'Elderly Care Directive: Older adults can be more sensitive to particulate pollution. Prefer gentle indoor movement over early-morning outdoor walks while PM2.5 is elevated.'
    );
  }
  if (v?.hasCardiovascularSensitive && currentPm25 > 80) {
    vulnerabilityAlerts.push(
      'Cardiovascular Caution: Fine particles are linked to extra strain on the heart and circulation. Avoid strenuous outdoor exertion until levels fall, and follow your clinician’s advice about symptoms.'
    );
  }

  const highNow = currentPm25 >= shieldThreshold;
  const commuteMode = profile?.commuteHabits.primaryMode;
  const isOpenRoadCommute = commuteMode === 'auto_rickshaw_two_wheeler';
  const commuteMinutes = profile?.commuteHabits.typicalDurationMinutes || 30;

  const quickActions: ActionItem[] = [
    {
      id: 'qa-masking',
      title: currentPm25 > 90 ? 'Wear High-Filtration N95 / FFP2 Outdoors' : 'Masking Optional for General Public',
      description:
        currentPm25 > 90
          ? `Cloth and surgical masks filter fine PM2.5 poorly. With PM2.5 at ${currentPm25} µg/m³, use a snug-fitting N95/FFP2 respirator for outdoor transit longer than about 15 minutes.`
          : `Ambient PM2.5 (${currentPm25} µg/m³) is manageable for most healthy adults on short errands without a specialized respirator; sensitive people may still prefer one.`,
      priority: currentPm25 > 120 ? 'critical' : currentPm25 > 60 ? 'high' : 'recommended',
      category: 'masking',
      icon: 'Shield',
      why: 'PM2.5 particles are small enough to reach deep into the lungs, and a respirator only helps if it seals well against the face.',
      supportingData: `Current PM2.5: ${currentPm25} µg/m³ (WHO 24-hour guideline: ${WHO_PM25_24H_GUIDELINE} µg/m³).`,
      reconsiderCondition: 'If PM2.5 falls below about 30 µg/m³, a respirator is generally optional for the general population.',
    },
    {
      id: 'qa-ventilation',
      title: highNow
        ? `Keep Windows Closed — Await Lower-Pollution Window${cleanestWindow ? ` (${cleanestWindow.startHour})` : ''}`
        : 'Relatively Better 15–20 Min Airing Window',
      description: highNow
        ? `Outdoor PM2.5 is high right now, so opening windows would bring that air indoors. Delay room ventilation until ${windowOrFallback}.`
        : currentPm25 > 35
        ? `Outdoor PM2.5 is moderately elevated. If you need to air rooms, do it briefly during ${windowOrFallback}.`
        : 'Open opposite windows for 15–20 minutes to cross-ventilate and clear stale indoor air and moisture.',
      priority: highNow ? 'critical' : 'recommended',
      category: 'ventilation',
      icon: 'Wind',
      why: 'Ventilating while outdoor particulate levels are high draws that air directly into living spaces.',
      supportingData: cleanestWindow
        ? `Lower-pollution window from the forecast: ${cleanestWindow.displayRange} (forecast mean PM2.5 ${cleanestWindow.avgPm25} µg/m³).`
        : 'No lower-pollution window could be determined from the available forecast.',
      reconsiderCondition: 'Reconsider if the next update shows PM2.5 changing materially.',
    },
    {
      id: 'qa-purifier',
      title: profile?.homeEnvironment.hasAirPurifier
        ? 'Run Living Area Air Purifier on Medium/Auto'
        : 'Create a Low-Cost Indoor Clean Zone',
      description: profile?.homeEnvironment.hasAirPurifier
        ? 'Close internal room doors to concentrate filtration on the rooms you use most, and keep the purifier running while outdoor PM2.5 is elevated.'
        : 'Damp-mop instead of dry-sweeping to avoid stirring up settled dust, and use rolled towels to reduce drafts under exterior doors. See Indoor Guardian for a DIY filter option.',
      priority: currentPm25 > 100 ? 'high' : 'recommended',
      category: 'purifier',
      icon: 'Sparkles',
      why: 'Outdoor particles infiltrate through gaps and open windows, so without filtration indoor levels often track outdoor levels.',
      supportingData: 'Purifier sizing guidance (about 4 air changes per hour) is in Indoor Guardian. AEROVA does not measure indoor air.',
      reconsiderCondition: 'If outdoor PM2.5 is low, natural ventilation can replace some filtration.',
    },
    {
      id: 'qa-commute',
      title: isOpenRoadCommute
        ? 'High Roadway Commute Exposure: Wear Fitted N95'
        : 'Commute Cabin: Set AC to Internal Recirculation',
      description: isOpenRoadCommute
        ? `Open-air two-wheeler and auto transit exposes you directly to traffic exhaust. Consider a well-fitted N95 for your ${commuteMinutes}-minute commute.`
        : 'Recirculation mode (with a clean cabin filter) generally draws in less roadside exhaust than fresh-air mode. Alternate with fresh air periodically on long trips.',
      priority: currentPm25 > 80 ? 'high' : 'recommended',
      category: 'commute',
      icon: 'Navigation',
      why: 'Air close to busy roads typically carries more traffic-related pollution than city background air.',
      supportingData: `Primary commute: ${commuteMode ? commuteMode.replace(/_/g, ' ') : 'not set in your household profile'}.`,
      reconsiderCondition: 'Switch recirculation off briefly every 30 minutes or so on long trips to limit carbon dioxide build-up.',
    },
  ];

  // Per-period forecast statistics, computed from the actual hourly series.
  const stats = Object.fromEntries(
    PERIODS.map((def) => [def.period, periodStats(airData.hourly, def)])
  ) as Record<TimeOfDay, PeriodStats>;

  const known = PERIODS.map((d) => stats[d.period].pm25).filter((n): n is number => n !== null);
  const rankNote = (pm25: number | null): string => {
    if (pm25 === null || known.length < 2) return '';
    if (pm25 === Math.max(...known)) return ' This is the highest of the four periods in the current forecast.';
    if (pm25 === Math.min(...known)) return ' This is the lowest of the four periods in the current forecast.';
    return '';
  };
  const dayNote = (period: TimeOfDay): string => (stats[period].isNextDay ? " (tomorrow's forecast)" : '');
  const morning = stats.morning.pm25;
  const afternoon = stats.afternoon.pm25;
  const evening = stats.evening.pm25;
  const night = stats.night.pm25;
  const elevatedAt = (pm25: number | null): boolean => pm25 !== null && pm25 >= cautionThreshold;

  const blockBase = (def: PeriodDefinition) => ({
    period: def.period,
    label: def.label,
    timeRange: def.timeRange,
    expectedAqiCategory: stats[def.period].pm25 === null ? 'Forecast unavailable' : describePm25Level(stats[def.period].pm25 as number),
    expectedPm25: stats[def.period].pm25,
  });
  const [morningDef, afternoonDef, eveningDef, nightDef] = PERIODS;

  const dailyBlocks: TimeBlockPlan[] = [
    {
      ...blockBase(morningDef),
      summary: `Forecast mean PM2.5 for the morning${dayNote('morning')}: ${fmt(morning)}.${rankNote(morning)} In many winter cities, cool still mornings and commuter traffic push particulate levels up, so check the forecast before outdoor cardio.`,
      actions: [
        {
          id: 'm-1',
          title: 'Indoor Aerobic Alternative',
          description: 'Do bodyweight circuits, yoga, or indoor mobility routines instead of outdoor road running.',
          priority: morning !== null && morning > 80 ? 'high' : 'recommended',
          category: 'exercise',
          icon: 'Activity',
          why: 'Exercise raises your breathing rate, so you inhale more air, and more particles, per minute when the air is polluted.',
          supportingData: `Forecast morning mean PM2.5: ${fmt(morning)}.`,
          reconsiderCondition: 'Outdoor exercise is more reasonable once PM2.5 is near or below the WHO 24-hour guideline (15 µg/m³).',
        },
        {
          id: 'm-2',
          title: 'Keep External Doors & Windows Sealed',
          description: 'Close bedroom and front-door gaps. A door sweep or rolled towel at exterior thresholds can reduce drafts.',
          priority: elevatedAt(morning) ? 'high' : 'optional',
          category: 'ventilation',
          icon: 'DoorClosed',
          why: 'Keeping outdoor air out helps when morning particulate levels are elevated.',
          supportingData: `Forecast morning mean PM2.5: ${fmt(morning)}.`,
          reconsiderCondition: `Ventilate during the lower-pollution window instead (${windowOrFallback}).`,
        },
      ],
    },
    {
      ...blockBase(afternoonDef),
      summary: `Forecast mean PM2.5 for the afternoon${dayNote('afternoon')}: ${fmt(afternoon)}.${rankNote(afternoon)} Midday heating often mixes the air and lowers surface pollution, but the forecast values are what to rely on.`,
      actions: [
        {
          id: 'a-1',
          title: '20-Minute Lower-Pollution Ventilation Window',
          description: `Open opposite windows for 15–20 minutes during ${windowOrFallback} to refresh indoor air.`,
          priority: 'recommended',
          category: 'ventilation',
          icon: 'Wind',
          why: 'Airing rooms when outdoor PM2.5 is at its forecast low limits how much pollution comes indoors.',
          supportingData: cleanestWindow
            ? `Calculated lower-pollution window: ${cleanestWindow.displayRange} (forecast mean ${cleanestWindow.avgPm25} µg/m³).`
            : 'No lower-pollution window could be determined from the available forecast.',
          reconsiderCondition: 'If dust gusts or smoke are visible, keep windows latched.',
        },
        {
          id: 'a-2',
          title: 'Essential Outdoor Errands & Transit',
          description: 'Schedule market visits, school pick-ups, and groceries for the forecast low-PM2.5 hours.',
          priority: 'recommended',
          category: 'commute',
          icon: 'ShoppingBag',
          why: 'Choosing hours with lower forecast PM2.5 reduces your total exposure for the same errands.',
          supportingData: `Forecast afternoon mean PM2.5: ${fmt(afternoon)}; morning: ${fmt(morning)}.`,
          reconsiderCondition: 'Wear a fitted N95 if you will be beside congested roads.',
        },
      ],
    },
    {
      ...blockBase(eveningDef),
      summary: `Forecast mean PM2.5 for the evening${dayNote('evening')}: ${fmt(evening)}.${rankNote(evening)} Rush-hour traffic and evening cooking often add to particulate levels as the air cools.`,
      actions: [
        {
          id: 'e-1',
          title: 'Kitchen Exhaust Cooking Protocol',
          description: profile?.homeEnvironment.hasKitchenExhaust
            ? 'Turn the kitchen exhaust on a couple of minutes before frying or cooking, and let it run for several minutes afterwards.'
            : 'Open a window or vent in the kitchen away from living areas while cooking.',
          priority: 'recommended',
          category: 'cooking',
          icon: 'Flame',
          why: 'Frying and high-heat cooking can sharply raise indoor particulate levels.',
          supportingData: `Cooking setup: ${profile?.homeEnvironment.cookingArrangement.replace(/_/g, ' ') || 'not set in your household profile'}.`,
          reconsiderCondition: 'Applies whenever you cook with oil or open flame, regardless of outdoor air.',
        },
        {
          id: 'e-2',
          title: v?.hasChildren ? 'Children Play Indoors' : 'Avoid Evening Roadside Exertion',
          description: v?.hasChildren
            ? 'Offer indoor games or activities instead of open-ground evening sports.'
            : 'Avoid running or walking beside congested roads during evening rush hour.',
          priority: evening !== null && evening > 90 ? 'critical' : 'recommended',
          category: 'exercise',
          icon: 'Users',
          why: 'Evening traffic emissions often coincide with the air cooling and settling near the ground.',
          supportingData: `Forecast evening mean PM2.5: ${fmt(evening)}.`,
          reconsiderCondition: 'Choose a park away from main roads, or an indoor filtered facility, if you do go out.',
        },
      ],
    },
    {
      ...blockBase(nightDef),
      summary: `Forecast mean PM2.5 overnight${dayNote('night')}: ${fmt(night)}.${rankNote(night)} Preparing the bedroom before sleep can help keep your sleeping space cleaner.`,
      actions: [
        {
          id: 'n-1',
          title: 'Bedroom Air Pre-Scrub Protocol',
          description: profile?.homeEnvironment.hasAirPurifier
            ? 'Run the bedroom purifier on a high setting for about 30–45 minutes before sleep with the door closed, then switch to a quiet night setting.'
            : 'Wipe bedroom surfaces with a damp cloth and make sure window latches are tight.',
          priority: elevatedAt(night) ? 'high' : 'recommended',
          category: 'sleep',
          icon: 'Moon',
          why: 'A purifier running in a reasonably closed room can lower particle levels before you sleep.',
          supportingData: `Forecast overnight mean PM2.5: ${fmt(night)}.`,
          reconsiderCondition: 'Keep the bedroom door closed so unfiltered air from other rooms does not dilute the effect.',
        },
        {
          id: 'n-2',
          title: 'Hydration & Wind-Down',
          description: 'Stay hydrated with warm fluids. If your clinician has recommended nasal rinsing, use boiled-and-cooled or sterile water.',
          priority: 'optional',
          category: 'hydration',
          icon: 'Droplets',
          why: 'Staying hydrated helps keep airways comfortable. Evidence that rinses remove pollutants is limited, so treat this as comfort care.',
          supportingData: 'General comfort guidance, not a treatment for pollution exposure.',
          reconsiderCondition: 'Speak to a clinician if you have persistent cough, wheeze or chest tightness.',
        },
      ],
    },
  ];

  return {
    primaryBanner: { status, badge, headline, subhead, bgClass, textClass, borderClass },
    dailyBlocks,
    quickActions,
    vulnerabilityAlerts,
  };
}
