// Clean Air / Lower-Pollution Window Finder
// Identifies optimal contiguous time windows for outdoor errands and ventilation.
// Ensures strict chronological consistency and explicit (Next Day) labeling when crossing midnight.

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

/**
 * Calculates the optimal contiguous lower-pollution window from hourly forecast data.
 * @param hourly Chronological array of hourly air quality predictions
 * @param windowDurationHours Desired window size in hours (default 3 hours)
 */
export function calculateCleanAirWindow(
  hourly: HourlyAirData[],
  windowDurationHours: number = 3
): CleanAirWindowResult {
  if (!hourly || hourly.length === 0) {
    return {
      startHour: '13:00',
      endHour: '16:00',
      displayRange: '13:00 – 16:00',
      avgPm25: 45,
      qualityLabel: 'Lower-Pollution Window',
      bestFor: 'Relatively lower-exposure window for brief room airing, necessary errands, and transit.',
      crossesMidnight: false,
    };
  }

  const duration = Math.min(windowDurationHours, hourly.length);
  let bestStartIndex = 0;
  let lowestAvgPm25 = Infinity;

  // Search for the contiguous window of size `duration` with the lowest average PM2.5
  for (let i = 0; i <= hourly.length - duration; i++) {
    const slice = hourly.slice(i, i + duration);
    const sum = slice.reduce((acc, h) => acc + h.pm2_5, 0);
    const avg = sum / duration;

    if (avg < lowestAvgPm25) {
      lowestAvgPm25 = avg;
      bestStartIndex = i;
    }
  }

  // Mark cleanest window flags in the array
  for (let i = 0; i < hourly.length; i++) {
    hourly[i].isCleanestWindow = i >= bestStartIndex && i < bestStartIndex + duration;
  }

  const startEntry = hourly[bestStartIndex];
  const lastEntryInWindow = hourly[bestStartIndex + duration - 1];

  // Parse start hour
  const startHourStr = startEntry.hourLabel; // "13:00"
  const startHourNum = parseInt(startHourStr.split(':')[0], 10);

  // Compute end hour: completion of the last hour in the window
  // (e.g., if window covers hour 13, 14, 15, it finishes at 16:00)
  const lastHourNum = parseInt(lastEntryInWindow.hourLabel.split(':')[0], 10);
  const endHourNum = (lastHourNum + 1) % 24;
  const endHourBaseStr = `${endHourNum.toString().padStart(2, '0')}:00`;

  // Determine if window crosses midnight
  // It crosses midnight if endHourNum < startHourNum or if the dates differ
  let crossesMidnight = false;
  if (startEntry.time && lastEntryInWindow.time) {
    const startDate = new Date(startEntry.time).getUTCDate();
    const endDate = new Date(lastEntryInWindow.time).getUTCDate();
    if (startDate !== endDate || endHourNum <= startHourNum) {
      crossesMidnight = true;
    }
  } else if (endHourNum <= startHourNum) {
    crossesMidnight = true;
  }

  const endHourStr = crossesMidnight ? `${endHourBaseStr} (Next Day)` : endHourBaseStr;
  const displayRange = `${startHourStr} – ${endHourStr}`;

  return {
    startHour: startHourStr,
    endHour: endHourStr,
    displayRange,
    avgPm25: Math.round(lowestAvgPm25 * 10) / 10,
    qualityLabel: 'Lower-Pollution Window',
    bestFor: 'Relatively lower-exposure window for brief room airing, necessary errands, and transit.',
    crossesMidnight,
  };
}
