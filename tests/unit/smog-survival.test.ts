import { describe, it, expect } from 'vitest';
import { evaluateSmogSurvivalPlan } from '../../src/lib/engine/smogSurvival';
import { generateRealisticDemoData } from '../../src/lib/aqi/demoData';
import { INITIAL_HOUSEHOLD_PROFILE } from '../../src/lib/storage/localStorage';

describe('Smog Survival Mode Evaluation', () => {
  const highSmogData = generateRealisticDemoData('Delhi', 28.6, 77.2, 'US_EPA', 'high_smog');
  const cleanAirData = generateRealisticDemoData('Rural', 20.0, 75.0, 'US_EPA', 'moderate');
  cleanAirData.current.pollutants.pm2_5 = 20;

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

  it('includes indoor activity alternatives with quantified reduction percentages', () => {
    const plan = evaluateSmogSurvivalPlan(highSmogData, INITIAL_HOUSEHOLD_PROFILE, false);
    expect(plan.indoorAlternatives.length).toBeGreaterThanOrEqual(3);
    for (const alt of plan.indoorAlternatives) {
      expect(alt.exposureReductionPercent).toBeGreaterThan(50);
      expect(alt.indoorAlternative).toBeDefined();
    }
  });

  it('contains bedroom night preparation protocols for sleep recovery', () => {
    const plan = evaluateSmogSurvivalPlan(highSmogData, INITIAL_HOUSEHOLD_PROFILE, false);
    expect(plan.nighttimePrep.length).toBeGreaterThanOrEqual(3);
  });
});
