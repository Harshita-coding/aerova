// Clean Air / Lower-Pollution Window Finder
// Identifies the best contiguous run of hours (lowest average PM2.5) for errands and ventilation.
// Never invents a window: with no forecast data it returns null and callers must say so.

import { HourlyAirData } from '@/types/airQuality';

export interface CleanAirWindowResult {
  startHour: string;       // e.g. "13:00"
  endHour: string;         // e.g. "16:00" or "02:00 (Next Day)"
  displayRange: string;    // e.g. "13:00 – 16:00" or "23:00 – 02:00 (Next Day)"
  avgPm25: number;
  qualityLabel: string;
  bestFor: string;
  crossesMidnight: boolean;
}

const QUALITY_LABEL = 'Lower-Pollution Window';
const BEST_FOR =
  'Relatively lower-exposure window for brief room airing, necessary errands, and transit.';

function hourOf(label: string): number {
  return parseInt(label.split(':')[0], 10);
}

/**
 * Finds the contiguous window of `windowDurationHours` with the lowest average PM2.5.
 *
 * Side effect (relied on by the UI): sets `isCleanestWindow` on every entry of `hourly`.
 *
 * @returns the window, or null when `hourly` is empty.
 */
export function calculateCleanAirWindow(
  hourly: HourlyAirData[],
  windowDurationHours: number = 3
): CleanAirWindowResult | null {
  if (!hourly || hourly.length === 0) return null;

  const duration = Math.max(1, Math.min(Math.floor(windowDurationHours), hourly.length));

  let bestStartIndex = 0;
  let lowestAvgPm25 = Infinity;

  // Sliding sum keeps this O(n) rather than re-slicing for every start index.
  let runningSum = 0;
  for (let i = 0; i < hourly.length; i++) {
    runningSum += hourly[i].pm2_5;
    if (i >= duration) runningSum -= hourly[i - duration].pm2_5;
    if (i >= duration - 1) {
      const avg = runningSum / duration;
      if (avg < lowestAvgPm25) {
        lowestAvgPm25 = avg;
        bestStartIndex = i - duration + 1;
      }
    }
  }

  for (let i = 0; i < hourly.length; i++) {
    hourly[i].isCleanestWindow = i >= bestStartIndex && i < bestStartIndex + duration;
  }

  const windowEntries = hourly.slice(bestStartIndex, bestStartIndex + duration);
  const startHourNum = hourOf(windowEntries[0].hourLabel);
  const lastHourNum = hourOf(windowEntries[windowEntries.length - 1].hourLabel);
  const endHourNum = (lastHourNum + 1) % 24;

  // Crossing is detected from the hour labels themselves (independent of how `time` is
  // formatted): either the hour wraps inside the window, or the window ends at/after
  // the next midnight (end hour <= start hour).
  let wrappedInside = false;
  for (let i = 1; i < windowEntries.length; i++) {
    if (hourOf(windowEntries[i].hourLabel) < hourOf(windowEntries[i - 1].hourLabel)) {
      wrappedInside = true;
      break;
    }
  }
  const crossesMidnight = wrappedInside || endHourNum <= startHourNum;

  const startHour = windowEntries[0].hourLabel;
  const endBase = `${endHourNum.toString().padStart(2, '0')}:00`;
  const endHour = crossesMidnight ? `${endBase} (Next Day)` : endBase;

  return {
    startHour,
    endHour,
    displayRange: `${startHour} – ${endHour}`,
    avgPm25: Math.round(lowestAvgPm25 * 10) / 10,
    qualityLabel: QUALITY_LABEL,
    bestFor: BEST_FOR,
    crossesMidnight,
  };
}
