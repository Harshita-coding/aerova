// Single source of truth for AEROVA's PM2.5 action thresholds (µg/m³).
//
// These are AEROVA's own guidance heuristics for choosing which advice to show. They are NOT
// regulatory limits or medical thresholds. The WHO 2021 24-hour PM2.5 guideline (15 µg/m³) is
// shown wherever a reference value is useful.

import { HouseholdProfile } from '@/types/household';

export const WHO_PM25_24H_GUIDELINE = 15;

/** Default PM2.5 at which Smog Shield mode activates for a standard household. */
export const DEFAULT_SHIELD_PM25 = 120;
/** PM2.5 at which Smog Shield escalates to its highest severity. */
export const EMERGENCY_PM25 = 250;
/** PM2.5 at which routine timing advice ("caution") starts for a standard household. */
export const CAUTION_PM25 = 45;
/** Households with children, older adults or heart/lung sensitivity act at 75 % of the thresholds. */
export const SENSITIVE_HOUSEHOLD_FACTOR = 0.75;

export const MIN_ALERT_THRESHOLD = 35;
export const MAX_ALERT_THRESHOLD = 500;

type ProfileLike = Pick<HouseholdProfile, 'vulnerabilities'> &
  Partial<Pick<HouseholdProfile, 'preferences'>>;

export function isSensitiveHousehold(profile?: Pick<HouseholdProfile, 'vulnerabilities'>): boolean {
  const v = profile?.vulnerabilities;
  return Boolean(v?.hasChildren || v?.hasElderly || v?.hasRespiratorySensitive || v?.hasCardiovascularSensitive);
}

function factor(profile?: ProfileLike): number {
  return isSensitiveHousehold(profile) ? SENSITIVE_HOUSEHOLD_FACTOR : 1;
}

/** PM2.5 (µg/m³) at which Smog Shield activates for this household. */
export function getShieldThreshold(profile?: ProfileLike): number {
  const configured = profile?.preferences?.highPollutionAlertThreshold;
  const base =
    typeof configured === 'number' && Number.isFinite(configured)
      ? Math.min(MAX_ALERT_THRESHOLD, Math.max(MIN_ALERT_THRESHOLD, configured))
      : DEFAULT_SHIELD_PM25;
  return Math.round(base * factor(profile));
}

/** PM2.5 (µg/m³) at which "moderate caution" advice starts. Never above the shield threshold. */
export function getCautionThreshold(profile?: ProfileLike): number {
  return Math.min(Math.round(CAUTION_PM25 * factor(profile)), getShieldThreshold(profile));
}

/** Plain-language PM2.5 level used for time-block labels. Purely a function of the number. */
export function describePm25Level(pm25: number): string {
  if (pm25 <= WHO_PM25_24H_GUIDELINE) return 'Low PM2.5';
  if (pm25 <= 35) return 'Moderate PM2.5';
  if (pm25 <= 60) return 'Elevated PM2.5';
  if (pm25 <= 120) return 'High PM2.5';
  return 'Very high PM2.5';
}
