import { describe, it, expect } from 'vitest';
import { generateDailyRecommendations } from '../../src/lib/engine/recommendationEngine';
import { liveLike, samplePayload, withCurrentPm25 } from '../helpers/fixtures';
import { INITIAL_HOUSEHOLD_PROFILE } from '../../src/lib/storage/localStorage';
import { HouseholdProfile } from '../../src/types/household';

describe('Deterministic Recommendation Engine', () => {
  const highSmogData = withCurrentPm25(samplePayload(8, 'high_smog'), 185);
  const cleanAirData = withCurrentPm25(samplePayload(14, 'moderate'), 15);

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

  it('never invents a clean-air window when the forecast has none', () => {
    const noWindow = liveLike(highSmogData);
    noWindow.cleanAirWindows = [];
    const recs = generateDailyRecommendations(noWindow, INITIAL_HOUSEHOLD_PROFILE);
    const text = JSON.stringify(recs);
    expect(text).not.toContain('13:00');
    expect(text).not.toContain('16:00');
    expect(text).toContain('No lower-pollution window could be determined');
  });

  it('derives time-block levels from the forecast numbers, not fixed labels', () => {
    const recs = generateDailyRecommendations(cleanAirData, INITIAL_HOUSEHOLD_PROFILE);
    for (const block of recs.dailyBlocks) {
      expect(block.expectedPm25).not.toBeNull();
      if ((block.expectedPm25 as number) <= 15) expect(block.expectedAqiCategory).toBe('Low PM2.5');
    }
    const evening = generateDailyRecommendations(cleanAirData, INITIAL_HOUSEHOLD_PROFILE).dailyBlocks[2];
    const evening2 = JSON.parse(JSON.stringify(cleanAirData));
    evening2.hourly.forEach((h: { pm2_5: number }) => (h.pm2_5 = 5));
    const low = generateDailyRecommendations(evening2, INITIAL_HOUSEHOLD_PROFILE).dailyBlocks[2];
    expect(low.expectedAqiCategory).toBe('Low PM2.5');
    expect(evening.expectedPm25).not.toBe(low.expectedPm25);
  });

  it('reports a missing forecast period as unavailable rather than substituting a value', () => {
    const sparse = liveLike(highSmogData);
    sparse.hourly = sparse.hourly.filter((h) => parseInt(h.hourLabel, 10) !== 14 && parseInt(h.hourLabel, 10) < 12 || parseInt(h.hourLabel, 10) > 16);
    const afternoon = generateDailyRecommendations(sparse, INITIAL_HOUSEHOLD_PROFILE).dailyBlocks[1];
    expect(afternoon.expectedPm25).toBeNull();
    expect(afternoon.expectedAqiCategory).toBe('Forecast unavailable');
  });

  it('does not contain unsourced statistics or asserted atmospheric conditions', () => {
    const text = JSON.stringify(generateDailyRecommendations(highSmogData, INITIAL_HOUSEHOLD_PROFILE));
    for (const banned of ['400%', '75%', '60-80%', 'up to 200%', 'currently traps', 'cellular respiratory rest']) {
      expect(text).not.toContain(banned);
    }
  });

  it('flags simulated sample data in the banner', () => {
    expect(generateDailyRecommendations(highSmogData).primaryBanner.subhead).toContain('Simulated sample data');
    expect(generateDailyRecommendations(liveLike(highSmogData)).primaryBanner.subhead).not.toContain('Simulated');
  });

  it('uses one shield threshold, lower for sensitive households', () => {
    const at100 = withCurrentPm25(samplePayload(8), 100);
    expect(generateDailyRecommendations(at100, INITIAL_HOUSEHOLD_PROFILE).primaryBanner.status).toBe('CAUTION');
    const sensitive: HouseholdProfile = {
      ...INITIAL_HOUSEHOLD_PROFILE,
      vulnerabilities: { ...INITIAL_HOUSEHOLD_PROFILE.vulnerabilities, hasElderly: true },
    };
    expect(generateDailyRecommendations(at100, sensitive).primaryBanner.status).toBe('SHIELD_MODE');
  });
});
