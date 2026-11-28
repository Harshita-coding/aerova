// Strict validation of the /api/copilot request body. Every field is checked, bounded and
// rebuilt into a fresh object, so unknown keys are dropped and nothing untrusted is passed
// through to the prompt unchanged.

import { AQI_SCALES, isAqiScale } from '@/types/airQuality';
import { CommuteMode, CookingArrangement } from '@/types/household';
import { CopilotAirContext, CopilotMessage, CopilotProfileContext } from '@/lib/gemini/context';
import { MAX_HISTORY_TURNS, MAX_MESSAGE_CHARS } from '@/lib/gemini/prompt';
import { asBoolean, asEnum, asNumberInRange, finiteNumber, isRecord, sanitizeLine, sanitizeMultiline } from '@/lib/utils/sanitize';

export const MAX_BODY_BYTES = 64 * 1024;
export const MAX_QUERY_CHARS = 1000;

export interface CopilotRequest {
  query: string;
  airData: CopilotAirContext;
  profile?: CopilotProfileContext;
  history: CopilotMessage[];
}

export type ParseResult = { ok: true; value: CopilotRequest } | { ok: false; error: string };

const COOKING: readonly CookingArrangement[] = ['lpg_gas', 'electric_induction', 'traditional_stove', 'open_kitchen'];
const COMMUTES: readonly CommuteMode[] = ['metro_train', 'air_conditioned_car', 'auto_rickshaw_two_wheeler', 'bus', 'walking_cycling'];
const HOUR_LABEL = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_CONCENTRATION = 10000;

function concentration(value: unknown): number | undefined {
  const n = finiteNumber(value);
  return n !== undefined && n >= 0 && n <= MAX_CONCENTRATION ? Math.round(n * 10) / 10 : undefined;
}

function parseAirData(raw: unknown): CopilotAirContext | null {
  if (!isRecord(raw) || !isRecord(raw.current) || !isRecord(raw.location)) return null;
  const pollutants = raw.current.pollutants;
  const aqi = raw.current.aqi;
  if (!isRecord(pollutants) || !isRecord(aqi)) return null;

  const pm25 = concentration(pollutants.pm2_5);
  const pm10 = concentration(pollutants.pm10);
  const aqiValue = finiteNumber(aqi.aqiValue);
  if (pm25 === undefined || pm10 === undefined || aqiValue === undefined || aqiValue < 0 || aqiValue > 1000) return null;

  const scale = aqi.scaleUsed;
  if (!isAqiScale(scale)) return null;

  const dataSource = isRecord(raw.dataSource) ? raw.dataSource : {};

  const hourly = (Array.isArray(raw.hourly) ? raw.hourly : [])
    .slice(0, 48)
    .flatMap((h) => {
      if (!isRecord(h) || typeof h.hourLabel !== 'string' || !HOUR_LABEL.test(h.hourLabel)) return [];
      const value = concentration(h.pm2_5);
      return value === undefined ? [] : [{ hourLabel: h.hourLabel, pm2_5: value }];
    });

  const cleanAirWindows = (Array.isArray(raw.cleanAirWindows) ? raw.cleanAirWindows : [])
    .slice(0, 3)
    .flatMap((w) => {
      if (!isRecord(w)) return [];
      const startHour = sanitizeLine(w.startHour, 20);
      const endHour = sanitizeLine(w.endHour, 30);
      const avgPm25 = concentration(w.avgPm25);
      if (!startHour || !endHour || avgPm25 === undefined) return [];
      const displayRange = sanitizeLine(w.displayRange, 60);
      return [{ startHour, endHour, avgPm25, ...(displayRange ? { displayRange } : {}) }];
    });

  const observedAt = sanitizeLine(dataSource.observedAt, 20);
  const timezone = sanitizeLine(dataSource.timezone, 40);
  const provider = sanitizeLine(dataSource.provider, 100);

  return {
    location: { name: sanitizeLine(raw.location.name, 80) || 'Unknown location' },
    dataSource: {
      isDemoFallback: asBoolean(dataSource.isDemoFallback, false),
      ...(provider ? { provider } : {}),
      ...(observedAt ? { observedAt } : {}),
      ...(timezone ? { timezone } : {}),
    },
    current: {
      pollutants: {
        pm2_5: pm25,
        pm10,
        nitrogen_dioxide: concentration(pollutants.nitrogen_dioxide),
        ozone: concentration(pollutants.ozone),
      },
      aqi: {
        aqiValue: Math.round(aqiValue),
        category: sanitizeLine(aqi.category, 20) || 'Unknown',
        primaryPollutant: sanitizeLine(aqi.primaryPollutant, 20) || 'Unknown',
        scaleUsed: asEnum(scale, AQI_SCALES, 'US_EPA'),
      },
    },
    hourly,
    cleanAirWindows,
  };
}

function parseProfile(raw: unknown): CopilotProfileContext | undefined {
  if (!isRecord(raw)) return undefined;
  const v = isRecord(raw.vulnerabilities) ? raw.vulnerabilities : {};
  const c = isRecord(raw.commuteHabits) ? raw.commuteHabits : {};
  const h = isRecord(raw.homeEnvironment) ? raw.homeEnvironment : {};
  return {
    vulnerabilities: {
      hasChildren: asBoolean(v.hasChildren, false),
      hasElderly: asBoolean(v.hasElderly, false),
      hasRespiratorySensitive: asBoolean(v.hasRespiratorySensitive, false),
      hasCardiovascularSensitive: asBoolean(v.hasCardiovascularSensitive, false),
    },
    commuteHabits: {
      primaryMode: asEnum(c.primaryMode, COMMUTES, 'metro_train'),
      typicalDurationMinutes: Math.round(asNumberInRange(c.typicalDurationMinutes, 0, 600, 30)),
    },
    homeEnvironment: {
      hasAirPurifier: asBoolean(h.hasAirPurifier, false),
      cookingArrangement: asEnum(h.cookingArrangement, COOKING, 'lpg_gas'),
      hasKitchenExhaust: asBoolean(h.hasKitchenExhaust, false),
    },
  };
}

function parseHistory(raw: unknown): CopilotMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-MAX_HISTORY_TURNS * 2).flatMap((m) => {
    if (!isRecord(m) || (m.role !== 'user' && m.role !== 'model')) return [];
    const content = sanitizeMultiline(m.content, MAX_MESSAGE_CHARS);
    return content ? [{ role: m.role, content } as CopilotMessage] : [];
  });
}

export function parseCopilotRequest(body: unknown): ParseResult {
  if (!isRecord(body)) return { ok: false, error: 'Request body must be a JSON object.' };

  const query = sanitizeMultiline(body.query, MAX_QUERY_CHARS);
  if (!query) return { ok: false, error: 'A non-empty "query" string is required.' };
  if (typeof body.query === 'string' && body.query.trim().length > MAX_QUERY_CHARS) {
    return { ok: false, error: `"query" must be at most ${MAX_QUERY_CHARS} characters.` };
  }

  const airData = parseAirData(body.airData);
  if (!airData) return { ok: false, error: 'Valid air data context is required for grounded advice.' };

  return { ok: true, value: { query, airData, profile: parseProfile(body.profile), history: parseHistory(body.history) } };
}
