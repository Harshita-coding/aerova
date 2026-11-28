import { describe, it, expect } from 'vitest';
import { computeAqi } from '../../src/lib/aqi/scales';

describe('AQI Scales Calculation & Multi-Pollutant US EPA Methodology', () => {
  it('correctly calculates US EPA AQI for Good air (PM2.5 = 6 µg/m³)', () => {
    const result = computeAqi({ pm2_5: 6, pm10: 12, nitrogen_dioxide: 10, ozone: 15 }, 'US_EPA');
    expect(result.scaleUsed).toBe('US_EPA');
    expect(result.category).toBe('Good');
    expect(result.aqiValue).toBeGreaterThan(0);
    expect(result.aqiValue).toBeLessThanOrEqual(50);
    expect(result.primaryPollutant).toBe('PM2.5');
  });

  it('correctly categorizes US EPA AQI for Severe air (PM2.5 = 260 µg/m³)', () => {
    const result = computeAqi({ pm2_5: 260, pm10: 150, nitrogen_dioxide: 40, ozone: 30 }, 'US_EPA');
    expect(result.scaleUsed).toBe('US_EPA');
    expect(result.category).toBe('Severe');
    expect(result.aqiValue).toBeGreaterThanOrEqual(301);
  });

  it('correctly applies Multi-Pollutant maximum: PM10 governs when PM10 index > PM2.5 index', () => {
    // PM2.5 = 10 µg/m³ (US EPA index ~ 53)
    // PM10 = 220 µg/m³ (US EPA index ~ 133, Unhealthy for Sensitive Groups)
    const result = computeAqi(
      { pm2_5: 10, pm10: 220, nitrogen_dioxide: 20, ozone: 20 },
      'US_EPA'
    );
    expect(result.scaleUsed).toBe('US_EPA');
    expect(result.primaryPollutant).toBe('PM10');
    expect(result.aqiValue).toBeGreaterThan(100);
    expect(result.category).toBe('Poor'); // Unhealthy for Sensitive
  });

  it('correctly applies Multi-Pollutant maximum: NO2 governs when NO2 index > PM2.5 index', () => {
    // PM2.5 = 8 µg/m³ (index ~44)
    // NO2 = 300 µg/m³ (index ~112)
    const result = computeAqi(
      { pm2_5: 8, pm10: 30, nitrogen_dioxide: 300, ozone: 20 },
      'US_EPA'
    );
    expect(result.primaryPollutant).toBe('NO₂');
    expect(result.aqiValue).toBeGreaterThan(100);
  });

  it('correctly calculates Indian CPCB NAQI and preserves scale attribution', () => {
    const goodResult = computeAqi({ pm2_5: 25, pm10: 45, nitrogen_dioxide: 20, ozone: 20 }, 'INDIAN_NAQI');
    expect(goodResult.scaleUsed).toBe('INDIAN_NAQI');
    expect(goodResult.category).toBe('Good');

    const poorResult = computeAqi({ pm2_5: 110, pm10: 220, nitrogen_dioxide: 55, ozone: 30 }, 'INDIAN_NAQI');
    expect(poorResult.scaleUsed).toBe('INDIAN_NAQI');
    expect(poorResult.category).toBe('Poor');
  });

  it('correctly calculates European EAQI categories', () => {
    const eaqiGood = computeAqi({ pm2_5: 8, pm10: 15, nitrogen_dioxide: 10, ozone: 25 }, 'EUROPEAN_AQI');
    expect(eaqiGood.scaleUsed).toBe('EUROPEAN_AQI');
    expect(eaqiGood.aqiValue).toBe(1);
    expect(eaqiGood.category).toBe('Good');

    const eaqiPoor = computeAqi({ pm2_5: 60, pm10: 90, nitrogen_dioxide: 50, ozone: 40 }, 'EUROPEAN_AQI');
    expect(eaqiPoor.scaleUsed).toBe('EUROPEAN_AQI');
    expect(eaqiPoor.aqiValue).toBe(5);
    expect(eaqiPoor.category).toBe('Very Poor');
  });

  it('never mislabels European or US AQI as Indian NAQI', () => {
    const usResult = computeAqi({ pm2_5: 50, pm10: 80, nitrogen_dioxide: 20, ozone: 20 }, 'US_EPA');
    expect(usResult.scaleUsed).toBe('US_EPA');
    expect(usResult.scaleDescription).toContain('US EPA');
    expect(usResult.scaleDescription).not.toContain('CPCB');
  });
});

describe('AQI edge cases (regressions)', () => {
  it('does not return AQI 0 for concentrations that fall between published breakpoint bands', () => {
    // CPCB PM2.5 bands are 0-30 and 31-60: 30.5 used to fall through to AQI 0
    const r = computeAqi({ pm2_5: 30.5, pm10: 0 }, 'INDIAN_NAQI');
    expect(r.aqiValue).toBeGreaterThanOrEqual(50);
    expect(r.aqiValue).toBeLessThanOrEqual(51);
    // US PM2.5 gap 35.4 -> 35.5
    const us = computeAqi({ pm2_5: 35.45, pm10: 0 }, 'US_EPA');
    expect(us.aqiValue).toBeGreaterThanOrEqual(100);
    // CPCB 120 -> 121 and 250 -> 251
    expect(computeAqi({ pm2_5: 120.5, pm10: 0 }, 'INDIAN_NAQI').aqiValue).toBeGreaterThanOrEqual(300);
    expect(computeAqi({ pm2_5: 250.5, pm10: 0 }, 'INDIAN_NAQI').aqiValue).toBeGreaterThanOrEqual(400);
  });

  it('is monotonic across a sweep of PM2.5 values on every scale', () => {
    for (const scale of ['US_EPA', 'INDIAN_NAQI', 'EUROPEAN_AQI'] as const) {
      let prev = -1;
      for (let pm = 0; pm <= 600; pm += 0.5) {
        const v = computeAqi({ pm2_5: pm, pm10: 0 }, scale).aqiValue;
        expect(v).toBeGreaterThanOrEqual(prev);
        prev = v;
      }
    }
  });

  it('caps at 500 for extreme values and handles zero / invalid input', () => {
    expect(computeAqi({ pm2_5: 5000, pm10: 0 }, 'US_EPA').aqiValue).toBe(500);
    expect(computeAqi({ pm2_5: 0, pm10: 0 }, 'US_EPA').aqiValue).toBe(0);
    expect(computeAqi({ pm2_5: NaN, pm10: 0 }, 'US_EPA').aqiValue).toBe(0);
  });

  it('European index reports the governing pollutant and uses NO2 / O3 / SO2', () => {
    const pm10 = computeAqi({ pm2_5: 5, pm10: 130 }, 'EUROPEAN_AQI');
    expect(pm10.primaryPollutant).toBe('PM10');
    expect(pm10.aqiValue).toBe(5);
    const no2 = computeAqi({ pm2_5: 5, pm10: 10, nitrogen_dioxide: 300 }, 'EUROPEAN_AQI');
    expect(no2.primaryPollutant).toBe('NO₂');
    expect(no2.aqiValue).toBe(5);
    expect(computeAqi({ pm2_5: 5, pm10: 10, ozone: 500 }, 'EUROPEAN_AQI').aqiValue).toBe(6);
  });

  it('ignores pollutants the provider did not report', () => {
    const r = computeAqi({ pm2_5: 20, pm10: 30 }, 'US_EPA');
    expect(r.primaryPollutant).toBe('PM2.5');
  });
});
