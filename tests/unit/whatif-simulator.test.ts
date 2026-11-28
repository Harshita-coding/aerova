import { describe, it, expect } from 'vitest';
import { simulateExposureComparison as simulateRaw } from '../../src/lib/engine/simulator';

const simulateExposureComparison = (...args: Parameters<typeof simulateRaw>) => simulateRaw(...args)!;
import { samplePayload } from '../helpers/fixtures';

describe('What-If Exposure Simulator Engine', () => {
  const demoData = samplePayload(8);

  it('calculates exposure reduction when moving workout from 7 AM peak to 2 PM valley', () => {
    const result = simulateExposureComparison(
      {
        activityName: 'Outdoor Run',
        intensity: 'strenuous',
        durationMinutes: 45,
        plannedHour: 7,       // Morning Inversion peak
        alternativeHour: 14,  // Afternoon Solar valley
        withN95Mask: false,
      },
      demoData.hourly
    )

    expect(result.plannedHour).toBe(7);
    expect(result.alternativeHour).toBe(14);
    expect(result.reductionPercentage).toBeGreaterThan(0);
    expect(result.alternativeRelativeScore).toBeLessThan(result.plannedRelativeScore);
  });

  it('models ~90% particulate filtration when N95 mask is selected', () => {
    const withoutMask = simulateExposureComparison(
      {
        activityName: 'Brisk Walk',
        intensity: 'moderate',
        durationMinutes: 30,
        plannedHour: 10,
        alternativeHour: 10,
        withN95Mask: false,
      },
      demoData.hourly
    )

    const withMask = simulateExposureComparison(
      {
        activityName: 'Brisk Walk',
        intensity: 'moderate',
        durationMinutes: 30,
        plannedHour: 10,
        alternativeHour: 10,
        withN95Mask: true,
      },
      demoData.hourly
    )

    expect(withMask.reductionPercentage).toBeGreaterThanOrEqual(85);
    expect(withMask.alternativeRelativeScore).toBeLessThan(withoutMask.alternativeRelativeScore);
  });

  it('scales exposure with activity intensity (strenuous > moderate > light)', () => {
    const light = simulateExposureComparison(
      { activityName: 'Walk', intensity: 'light', durationMinutes: 30, plannedHour: 8, alternativeHour: 8, withN95Mask: false },
      demoData.hourly
    )
    const strenuous = simulateExposureComparison(
      { activityName: 'Run', intensity: 'strenuous', durationMinutes: 30, plannedHour: 8, alternativeHour: 8, withN95Mask: false },
      demoData.hourly
    )

    expect(strenuous.plannedRelativeScore).toBeGreaterThan(light.plannedRelativeScore);
  });

  it('includes explicit scientific assumptions and non-medical disclaimer', () => {
    const result = simulateExposureComparison(
      { activityName: 'Walk', intensity: 'light', durationMinutes: 30, plannedHour: 8, alternativeHour: 14, withN95Mask: true },
      demoData.hourly
    )

    expect(result.assumptions.length).toBeGreaterThanOrEqual(3);
    expect(result.disclaimer).toContain('does not calculate precise internal lung deposited dose');
  });

  it('reports a worse alternative as an increase, not as "-0%"', () => {
    const r = simulateRaw(
      { activityName: 'Walk', intensity: 'light', durationMinutes: 30, plannedHour: 14, alternativeHour: 7, withN95Mask: false },
      demoData.hourly
    )!;
    expect(r.changePercentage).toBeGreaterThan(0);
    expect(r.reductionPercentage).toBe(0);
  });

  it('refuses to simulate (no invented PM2.5) when the forecast is missing', () => {
    const scenario = { activityName: 'Run', intensity: 'moderate' as const, durationMinutes: 30, plannedHour: 7, alternativeHour: 14, withN95Mask: false };
    expect(simulateRaw(scenario, [])).toBeNull();
    expect(simulateRaw(scenario, demoData.hourly.filter((h) => h.hourLabel !== '14:00'))).toBeNull();
  });

  it('states the mask applies to the alternative plan only', () => {
    const r = simulateRaw(
      { activityName: 'Walk', intensity: 'light', durationMinutes: 30, plannedHour: 10, alternativeHour: 10, withN95Mask: true },
      demoData.hourly
    )!;
    expect(r.assumptions.join(' ')).toContain('alternative plan only');
    expect(r.plannedRelativeScore).toBeGreaterThan(r.alternativeRelativeScore);
  });
});
