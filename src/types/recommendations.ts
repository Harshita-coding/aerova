// Recommendation & Daily Intelligence Types for AEROVA

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type ActionPriority = 'critical' | 'high' | 'recommended' | 'optional';

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  priority: ActionPriority;
  category: 'masking' | 'ventilation' | 'exercise' | 'purifier' | 'commute' | 'cooking' | 'sleep' | 'hydration';
  icon: string;
  why: string;
  supportingData: string;
  reconsiderCondition: string;
  isCompleted?: boolean;
}

export interface TimeBlockPlan {
  period: TimeOfDay;
  label: string;
  timeRange: string;
  /** Plain-language PM2.5 level for the period (derived from the forecast numbers). */
  expectedAqiCategory: string;
  /** Forecast mean PM2.5 for the period, or null when the forecast does not cover it. */
  expectedPm25: number | null;
  summary: string;
  actions: ActionItem[];
}

export interface SmogSurvivalPlan {
  isActive: boolean;
  triggerReason: string;
  severityLevel: 'moderate_warning' | 'elevated_hazard' | 'emergency_shield';
  headline: string;
  calmExplanation: string;
  vitalDirectives: ActionItem[];
  indoorAlternatives: Array<{
    outdoorActivity: string;
    indoorAlternative: string;
    /** Why the swap helps, in qualitative terms (AEROVA does not measure indoor air). */
    rationale: string;
    /** Optional note derived from the live forecast (only present when data supports it). */
    forecastNote?: string;
  }>;
  familyChecklist: Array<{
    targetGroup: string;
    advice: string;
  }>;
  nighttimePrep: string[];
}

export interface CleanAirMission {
  id: string;
  title: string;
  description: string;
  category: 'habit' | 'indoor' | 'protection' | 'awareness';
  xpPoints: number;
  completed: boolean;
  completedAt?: string;
  badgeUnlock?: string;
}

export interface WhatIfScenario {
  activityName: string;
  intensity: 'light' | 'moderate' | 'strenuous';
  durationMinutes: number;
  plannedHour: number;      // 0 - 23
  alternativeHour: number;  // 0 - 23
  withN95Mask: boolean;
}

export interface WhatIfComparisonResult {
  plannedHour: number;
  alternativeHour: number;
  plannedPm25: number;
  alternativePm25: number;
  plannedRelativeScore: number;
  alternativeRelativeScore: number;
  /** Reduction in the relative score, clamped to 0–99 (0 when the alternative is not better). */
  reductionPercentage: number;
  /** Signed change of the alternative vs the plan: negative = lower exposure, positive = higher. */
  changePercentage: number;
  assumptions: string[];
  disclaimer: string;
}
