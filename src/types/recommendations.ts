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
  expectedAqiCategory: string;
  expectedPm25: number;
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
    exposureReductionPercent: number;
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
  reductionPercentage: number;
  assumptions: string[];
  disclaimer: string;
}
