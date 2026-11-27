import { describe, it, expect } from 'vitest';
import { generateDailyRecommendations } from '../../src/lib/engine/recommendationEngine';
import { generateRealisticDemoData } from '../../src/lib/aqi/demoData';
import { INITIAL_HOUSEHOLD_PROFILE } from '../../src/lib/storage/localStorage';
import { HouseholdProfile } from '../../src/types/household';

describe('Deterministic Recommendation Engine', () => {
  const highSmogData = generateRealisticDemoData('Delhi', 28.6, 77.2, 'US_EPA', 'high_smog');
  const cleanAirData = generateRealisticDemoData('Munich', 48.1, 11.5, 'US_EPA', 'moderate');
  cleanAirData.current.pollutants.pm2_5 = 15;

  it('triggers Shield Mode when PM2.5 is high (>120 µg/m³)', () => {
    const recs = generateDailyRecommendations(highSmogData, INITIAL_HOUSEHOLD_PROFILE);
    expect(recs.primaryBanner.status).toBe('SHIELD_MODE');
    expect(recs.primaryBanner.badge).toBe('Smog Shield Active');
  });

  it('provides optimal routine guidance with non-absolute safety language when PM2.5 is clean', () => {
    const recs = generateDailyRecommendations(cleanAirData, INITIAL_HOUSEHOLD_PROFILE);
    expect(recs.primaryBanner.status).toBe('OPTIMAL');
    expect(recs.primaryBanner.badge).toBe('Lower-Pollution Window');
    expect(recs.primaryBanner.badge).not.toContain('Safe Window');
  });

  it('lowers risk thresholds and generates child-specific alerts when children are present', () => {
    const childProfile: HouseholdProfile = {
      ...INITIAL_HOUSEHOLD_PROFILE,
      vulnerabilities: {
        ...INITIAL_HOUSEHOLD_PROFILE.vulnerabilities,
        hasChildren: true,
      },
    };

    const recs = generateDailyRecommendations(highSmogData, childProfile);
    const hasChildAlert = recs.vulnerabilityAlerts.some((a) => a.includes('Child Exposure Alert'));
    expect(hasChildAlert).toBe(true);
  });

  it('triggers respiratory sensitive alerts when asthma is flagged in the household', () => {
    const asthmaProfile: HouseholdProfile = {
      ...INITIAL_HOUSEHOLD_PROFILE,
      vulnerabilities: {
        ...INITIAL_HOUSEHOLD_PROFILE.vulnerabilities,
        hasRespiratorySensitive: true,
      },
    };

    const recs = generateDailyRecommendations(highSmogData, asthmaProfile);
    const hasAsthmaAlert = recs.vulnerabilityAlerts.some((a) => a.includes('Respiratory Sensitivity Notice'));
    expect(hasAsthmaAlert).toBe(true);
  });

  it('ensures all 4 daily time blocks (morning, afternoon, evening, night) are dynamically populated from forecast', () => {
    const recs = generateDailyRecommendations(highSmogData, INITIAL_HOUSEHOLD_PROFILE);
    expect(recs.dailyBlocks).toHaveLength(4);

    const periods = recs.dailyBlocks.map((b) => b.period);
    expect(periods).toEqual(['morning', 'afternoon', 'evening', 'night']);

    for (const block of recs.dailyBlocks) {
      expect(block.expectedPm25).toBeGreaterThan(0);
      expect(block.actions.length).toBeGreaterThan(0);
      for (const act of block.actions) {
        expect(act.why).toBeDefined();
        expect(act.why.length).toBeGreaterThan(5);
        expect(act.reconsiderCondition).toBeDefined();
        expect(act.title.toLowerCase()).not.toContain('safe to air');
      }
    }
  });

  it('never claims any activity is completely safe during severe pollution', () => {
    const recs = generateDailyRecommendations(highSmogData, INITIAL_HOUSEHOLD_PROFILE);
    for (const block of recs.dailyBlocks) {
      for (const act of block.actions) {
        expect(act.description.toLowerCase()).not.toContain('completely safe');
        expect(act.title.toLowerCase()).not.toContain('completely safe');
      }
    }
  });
});
