import { describe, it, expect } from 'vitest';
import { simulateExposureComparison } from '../../src/lib/engine/simulator';
import { generateRealisticDemoData } from '../../src/lib/aqi/demoData';

describe('What-If Exposure Simulator Engine', () => {
  const demoData = generateRealisticDemoData('Delhi', 28.6, 77.2);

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
    );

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
    );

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
    );

    expect(withMask.reductionPercentage).toBeGreaterThanOrEqual(85);
    expect(withMask.alternativeRelativeScore).toBeLessThan(withoutMask.alternativeRelativeScore);
  });

  it('scales exposure with activity intensity (strenuous > moderate > light)', () => {
    const light = simulateExposureComparison(
      { activityName: 'Walk', intensity: 'light', durationMinutes: 30, plannedHour: 8, alternativeHour: 8, withN95Mask: false },
      demoData.hourly
    );
    const strenuous = simulateExposureComparison(
      { activityName: 'Run', intensity: 'strenuous', durationMinutes: 30, plannedHour: 8, alternativeHour: 8, withN95Mask: false },
      demoData.hourly
    );

    expect(strenuous.plannedRelativeScore).toBeGreaterThan(light.plannedRelativeScore);
  });

  it('includes explicit scientific assumptions and non-medical disclaimer', () => {
    const result = simulateExposureComparison(
      { activityName: 'Walk', intensity: 'light', durationMinutes: 30, plannedHour: 8, alternativeHour: 14, withN95Mask: true },
      demoData.hourly
    );

    expect(result.assumptions.length).toBeGreaterThanOrEqual(3);
    expect(result.disclaimer).toContain('does not calculate precise internal lung deposited dose');
  });
});
