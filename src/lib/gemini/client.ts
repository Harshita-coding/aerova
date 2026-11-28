// Server-side Google Gemini client for AEROVA.
// - The API key is read from the server environment only and is sent in a header, never in the
//   body, a URL, a log line or a response.
// - Upstream error messages are never forwarded to the browser; users get fixed, generic text.
// - Logs contain only non-sensitive metadata (status codes, finish reason, timings), never the
//   question, the household profile or the key.

import { CopilotAirContext, CopilotMessage, CopilotProfileContext } from './context';
import { buildContents, buildSystemInstruction } from './prompt';

export type { CopilotMessage } from './context';

export interface CopilotResponse {
  text: string;
  source: 'gemini_api' | 'unconfigured_notice' | 'api_error';
  isConfigured: boolean;
  /** True when the model stopped because it hit the output limit (the answer may be cut off). */
  truncated?: boolean;
}

const GEMINI_MODEL = 'gemini-3.6-flash';
const GEMINI_TIMEOUT = 50000;
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const MESSAGES = {
  unconfigured:
    'Google Gemini AI Assistant is currently unconfigured. Please configure GEMINI_API_KEY in your server environment.',
  generic: 'AEROVA could not generate a response. Please try asking your question again.',
  busy: 'AEROVA AI is receiving a lot of requests right now. Please try again in a minute.',
  unavailable: 'AEROVA AI is temporarily unavailable. Please try again shortly.',
  timeout: 'AEROVA AI is taking longer than expected. Please try again.',
  network: 'AEROVA could not connect to Gemini. Please try again shortly.',
  safety: 'Your question could not be answered because it triggered a safety restriction. Please rephrase it.',
} as const;

function failure(text: string): CopilotResponse {
  return { text, source: 'api_error', isConfigured: true };
}

function isKeyConfigured(apiKey: string | undefined): apiKey is string {
  return Boolean(apiKey && apiKey.trim() !== '' && apiKey !== 'YOUR_GEMINI_API_KEY_HERE');
}

interface GeminiCandidate {
  content?: { parts?: Array<{ text?: string }> };
  finishReason?: string;
}
interface GeminiResponse {
  candidates?: GeminiCandidate[];
  promptFeedback?: { blockReason?: string };
}

export async function askGeminiCopilot(
  userQuery: string,
  airData: CopilotAirContext,
  profile?: CopilotProfileContext,
  conversationHistory: CopilotMessage[] = []
): Promise<CopilotResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!isKeyConfigured(apiKey)) {
    return { text: MESSAGES.unconfigured, source: 'unconfigured_notice', isConfigured: false };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT);
  const startedAt = Date.now();

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: buildSystemInstruction(airData, profile) }] },
        contents: buildContents(userQuery, conversationHistory),
        generationConfig: { temperature: 0.25, maxOutputTokens: 1500 },
      }),
    });

    let data: GeminiResponse & { error?: unknown } = {};
    try {
      data = await response.json();
    } catch {
      // Non-JSON body (e.g. an HTML error page from a proxy); handled via status below.
    }

    if (!response.ok) {
      console.error(`AEROVA Gemini HTTP ${response.status} after ${Date.now() - startedAt}ms`);
      return failure(response.status === 429 ? MESSAGES.busy : MESSAGES.unavailable);
    }

    const candidate = data.candidates?.[0];
    const finishReason = candidate?.finishReason;

    if (finishReason === 'SAFETY' || data.promptFeedback?.blockReason) {
      return failure(MESSAGES.safety);
    }

    const text = (candidate?.content?.parts ?? [])
      .map((part) => part.text ?? '')
      .join('')
      .trim();

    if (!text) {
      console.error(`AEROVA Gemini returned no text (finishReason=${finishReason ?? 'none'})`);
      return failure(MESSAGES.generic);
    }

    if (finishReason === 'MAX_TOKENS') {
      console.warn('AEROVA Gemini reached the maximum output token limit');
      return { text, source: 'gemini_api', isConfigured: true, truncated: true };
    }

    return { text, source: 'gemini_api', isConfigured: true };
  } catch (error: unknown) {
    const name = error instanceof Error ? error.name : 'UnknownError';
    console.error(`AEROVA Gemini request failed (${name}) after ${Date.now() - startedAt}ms`);
    return failure(name === 'AbortError' ? MESSAGES.timeout : MESSAGES.network);
  } finally {
    clearTimeout(timeout);
  }
}
