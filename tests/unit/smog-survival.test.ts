import { describe, it, expect } from 'vitest';
import { evaluateSmogSurvivalPlan } from '../../src/lib/engine/smogSurvival';
import { samplePayload, withCurrentPm25 } from '../helpers/fixtures';
import { INITIAL_HOUSEHOLD_PROFILE } from '../../src/lib/storage/localStorage';

describe('Smog Survival Mode Evaluation', () => {
  const highSmogData = withCurrentPm25(samplePayload(8, 'high_smog'), 185);
  const cleanAirData = withCurrentPm25(samplePayload(14, 'moderate'), 20);

  it('automatically activates when PM2.5 exceeds 120 µg/m³', () => {
    const plan = evaluateSmogSurvivalPlan(highSmogData, INITIAL_HOUSEHOLD_PROFILE, false);
    expect(plan.isActive).toBe(true);
    expect(plan.triggerReason).toContain('Automated Trigger');
  });

  it('respects manual override even when ambient air is clean', () => {
    const plan = evaluateSmogSurvivalPlan(cleanAirData, INITIAL_HOUSEHOLD_PROFILE, true);
    expect(plan.isActive).toBe(true);
    expect(plan.triggerReason).toContain('Manual Activation');
  });

  it('provides calm explanations that demystify thermal inversion without panic', () => {
    const plan = evaluateSmogSurvivalPlan(highSmogData, INITIAL_HOUSEHOLD_PROFILE, false);
    expect(plan.calmExplanation.toLowerCase()).toContain('temperature inversion');
    expect(plan.calmExplanation.toLowerCase()).toContain('panic');
  });

  it('explains indoor alternatives qualitatively, without invented percentages', () => {
    const plan = evaluateSmogSurvivalPlan(highSmogData, INITIAL_HOUSEHOLD_PROFILE, false);
    expect(plan.indoorAlternatives.length).toBeGreaterThanOrEqual(3);
    for (const alt of plan.indoorAlternatives) {
      expect(alt.rationale.length).toBeGreaterThan(10);
      expect(alt).not.toHaveProperty('exposureReductionPercent');
    }
    expect(plan.indoorAlternatives.some((a) => a.forecastNote?.includes('µg/m³'))).toBe(true);
  });

  it('shows standby (not an alarm) when air is clean and no override is set', () => {
    const plan = evaluateSmogSurvivalPlan(cleanAirData, INITIAL_HOUSEHOLD_PROFILE, false);
    expect(plan.isActive).toBe(false);
    expect(plan.headline).toBe('Smog Shield on Standby');
    expect(plan.triggerReason).toContain('Standby');
  });

  it('escalates severity by PM2.5 and by household sensitivity', () => {
    expect(evaluateSmogSurvivalPlan(withCurrentPm25(highSmogData, 300), undefined).severityLevel).toBe('emergency_shield');
    expect(evaluateSmogSurvivalPlan(withCurrentPm25(highSmogData, 130), undefined).severityLevel).toBe('elevated_hazard');
    const sensitive = { ...INITIAL_HOUSEHOLD_PROFILE, vulnerabilities: { ...INITIAL_HOUSEHOLD_PROFILE.vulnerabilities, hasChildren: true } };
    expect(evaluateSmogSurvivalPlan(withCurrentPm25(highSmogData, 95), sensitive).isActive).toBe(true);
    expect(evaluateSmogSurvivalPlan(withCurrentPm25(highSmogData, 95), INITIAL_HOUSEHOLD_PROFILE).isActive).toBe(false);
  });

  it('puts the checklist groups relevant to the household first', () => {
    const profile = { ...INITIAL_HOUSEHOLD_PROFILE, vulnerabilities: { ...INITIAL_HOUSEHOLD_PROFILE.vulnerabilities, hasRespiratorySensitive: true } };
    expect(evaluateSmogSurvivalPlan(highSmogData, profile).familyChecklist[0].targetGroup).toContain('Asthmatics');
  });

  it('does not hardcode a window time', () => {
    const text = JSON.stringify(evaluateSmogSurvivalPlan(highSmogData, INITIAL_HOUSEHOLD_PROFILE));
    expect(text).not.toContain('13:30');
    expect(text).not.toMatch(/60-80%|40-60%|5-10x|200%/);
  });

  it('contains bedroom night preparation protocols for sleep recovery', () => {
    const plan = evaluateSmogSurvivalPlan(highSmogData, INITIAL_HOUSEHOLD_PROFILE, false);
    expect(plan.nighttimePrep.length).toBeGreaterThanOrEqual(3);
  });
});
