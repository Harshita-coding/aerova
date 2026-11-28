import { describe, it, expect } from 'vitest';
import { calculateCleanAirWindow } from '../../src/lib/aqi/windowFinder';
import { HourlyAirData } from '../../src/types/airQuality';

describe('Clean Air / Lower-Pollution Window Calculation', () => {
  it('identifies the contiguous lowest-average 3-hour window in the afternoon', () => {
    const hourly: HourlyAirData[] = [
      { time: '2026-11-28T10:00', hourLabel: '10:00', pm2_5: 180, pm10: 220, nitrogen_dioxide: 40, ozone: 20, computedAqi: 230, category: 'Severe' },
      { time: '2026-11-28T11:00', hourLabel: '11:00', pm2_5: 150, pm10: 190, nitrogen_dioxide: 35, ozone: 30, computedAqi: 200, category: 'Very Poor' },
      { time: '2026-11-28T12:00', hourLabel: '12:00', pm2_5: 95, pm10: 120, nitrogen_dioxide: 25, ozone: 45, computedAqi: 172, category: 'Very Poor' },
      { time: '2026-11-28T13:00', hourLabel: '13:00', pm2_5: 75, pm10: 100, nitrogen_dioxide: 20, ozone: 50, computedAqi: 161, category: 'Very Poor' },
      { time: '2026-11-28T14:00', hourLabel: '14:00', pm2_5: 70, pm10: 95, nitrogen_dioxide: 20, ozone: 55, computedAqi: 158, category: 'Very Poor' },
      { time: '2026-11-28T15:00', hourLabel: '15:00', pm2_5: 72, pm10: 98, nitrogen_dioxide: 22, ozone: 50, computedAqi: 160, category: 'Very Poor' },
      { time: '2026-11-28T16:00', hourLabel: '16:00', pm2_5: 110, pm10: 140, nitrogen_dioxide: 30, ozone: 40, computedAqi: 180, category: 'Very Poor' },
      { time: '2026-11-28T17:00', hourLabel: '17:00', pm2_5: 160, pm10: 200, nitrogen_dioxide: 45, ozone: 25, computedAqi: 210, category: 'Severe' },
    ];

    const result = calculateCleanAirWindow(hourly, 3)!;

    // Contiguous 3-hour minimum is indices 3, 4, 5 (13:00, 14:00, 15:00), completing at 16:00
    expect(result.startHour).toBe('13:00');
    expect(result.endHour).toBe('16:00');
    expect(result.displayRange).toBe('13:00 – 16:00');
    expect(result.crossesMidnight).toBe(false);
    expect(result.avgPm25).toBeCloseTo(72.3, 1);
    expect(result.qualityLabel).toBe('Lower-Pollution Window');
  });

  it('guarantees start time is strictly chronologically before end time on the same day', () => {
    // Array where the single lowest value is later, but sliding window is computed
    const hourly: HourlyAirData[] = [
      { time: '2026-11-28T12:00', hourLabel: '12:00', pm2_5: 90, pm10: 100, nitrogen_dioxide: 20, ozone: 20, computedAqi: 169, category: 'Very Poor' },
      { time: '2026-11-28T13:00', hourLabel: '13:00', pm2_5: 85, pm10: 95, nitrogen_dioxide: 20, ozone: 20, computedAqi: 166, category: 'Very Poor' },
      { time: '2026-11-28T14:00', hourLabel: '14:00', pm2_5: 80, pm10: 90, nitrogen_dioxide: 20, ozone: 20, computedAqi: 164, category: 'Very Poor' },
      { time: '2026-11-28T15:00', hourLabel: '15:00', pm2_5: 65, pm10: 80, nitrogen_dioxide: 20, ozone: 20, computedAqi: 156, category: 'Very Poor' },
    ];

    const result = calculateCleanAirWindow(hourly, 2)!;
    const startNum = parseInt(result.startHour.split(':')[0], 10);
    const endNum = parseInt(result.endHour.split(':')[0], 10);

    // End time must never be earlier than start time on the same day
    expect(endNum).toBeGreaterThan(startNum);
  });

  it('correctly labels windows that cross midnight with explicit (Next Day)', () => {
    // Forecast starting at 22:00 and continuing past midnight
    const hourly: HourlyAirData[] = [
      { time: '2026-11-28T22:00', hourLabel: '22:00', pm2_5: 180, pm10: 200, nitrogen_dioxide: 30, ozone: 10, computedAqi: 230, category: 'Severe' },
      { time: '2026-11-28T23:00', hourLabel: '23:00', pm2_5: 50, pm10: 70, nitrogen_dioxide: 20, ozone: 10, computedAqi: 137, category: 'Poor' },
      { time: '2026-11-29T00:00', hourLabel: '00:00', pm2_5: 45, pm10: 65, nitrogen_dioxide: 15, ozone: 10, computedAqi: 124, category: 'Poor' },
      { time: '2026-11-29T01:00', hourLabel: '01:00', pm2_5: 48, pm10: 68, nitrogen_dioxide: 15, ozone: 10, computedAqi: 132, category: 'Poor' },
      { time: '2026-11-29T02:00', hourLabel: '02:00', pm2_5: 190, pm10: 220, nitrogen_dioxide: 40, ozone: 10, computedAqi: 240, category: 'Severe' },
    ];

    const result = calculateCleanAirWindow(hourly, 3)!;

    // Contiguous 3-hour block with lowest PM2.5 is 23:00, 00:00, 01:00 -> completes at 02:00 on Next Day
    expect(result.startHour).toBe('23:00');
    expect(result.endHour).toBe('02:00 (Next Day)');
    expect(result.crossesMidnight).toBe(true);
    expect(result.displayRange).toBe('23:00 – 02:00 (Next Day)');
  });

  it('marks isCleanestWindow flags strictly on the winning contiguous hours', () => {
    const hourly: HourlyAirData[] = [
      { time: '2026-11-28T08:00', hourLabel: '08:00', pm2_5: 200, pm10: 250, nitrogen_dioxide: 50, ozone: 10, computedAqi: 250, category: 'Severe' },
      { time: '2026-11-28T09:00', hourLabel: '09:00', pm2_5: 180, pm10: 220, nitrogen_dioxide: 45, ozone: 15, computedAqi: 230, category: 'Severe' },
      { time: '2026-11-28T10:00', hourLabel: '10:00', pm2_5: 60, pm10: 80, nitrogen_dioxide: 25, ozone: 20, computedAqi: 153, category: 'Poor' },
      { time: '2026-11-28T11:00', hourLabel: '11:00', pm2_5: 65, pm10: 85, nitrogen_dioxide: 25, ozone: 25, computedAqi: 156, category: 'Poor' },
      { time: '2026-11-28T12:00', hourLabel: '12:00', pm2_5: 190, pm10: 230, nitrogen_dioxide: 45, ozone: 20, computedAqi: 240, category: 'Severe' },
    ];

    calculateCleanAirWindow(hourly, 2);

    expect(hourly[0].isCleanestWindow).toBe(false);
    expect(hourly[1].isCleanestWindow).toBe(false);
    expect(hourly[2].isCleanestWindow).toBe(true);  // 10:00
    expect(hourly[3].isCleanestWindow).toBe(true);  // 11:00
    expect(hourly[4].isCleanestWindow).toBe(false);
  });
});

describe('Clean air window: edge cases', () => {
  const h = (time: string, pm: number): HourlyAirData => ({
    time, hourLabel: time.slice(11, 16), pm2_5: pm, pm10: pm, computedAqi: 100, category: 'Moderate',
  });

  it('returns null (never a made-up window) when there is no data', () => {
    expect(calculateCleanAirWindow([], 3)).toBeNull();
  });

  it('handles fewer hours than the requested duration', () => {
    const r = calculateCleanAirWindow([h('2026-11-28T10:00', 40), h('2026-11-28T11:00', 60)], 3);
    expect(r?.avgPm25).toBe(50);
    expect(r?.endHour).toBe('12:00');
  });

  it('marks a window ending exactly at midnight as ending next day', () => {
    const r = calculateCleanAirWindow(
      [h('2026-11-28T20:00', 90), h('2026-11-28T21:00', 20), h('2026-11-28T22:00', 20), h('2026-11-28T23:00', 20)],
      3
    );
    expect(r?.displayRange).toBe('21:00 – 00:00 (Next Day)');
    expect(r?.crossesMidnight).toBe(true);
  });

  it('does not depend on how the time string is formatted', () => {
    const r = calculateCleanAirWindow(
      [h('2026-11-28T22:00:00Z', 10), h('2026-11-28T23:00:00Z', 10), h('2026-11-29T00:00:00Z', 10), h('2026-11-29T01:00:00Z', 90)],
      3
    );
    expect(r?.displayRange).toBe('22:00 – 01:00 (Next Day)');
  });

  it('picks the earliest window on ties', () => {
    const r = calculateCleanAirWindow([h('2026-11-28T10:00', 30), h('2026-11-28T11:00', 30), h('2026-11-28T12:00', 30), h('2026-11-28T13:00', 30)], 2);
    expect(r?.startHour).toBe('10:00');
  });
});
