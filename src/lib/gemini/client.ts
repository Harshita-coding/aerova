
// Server-Side Google Gemini AI Client for AEROVA
// Secure Gemini API integration with timeout handling,
// complete response extraction, and diagnostic logging.

import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';

export interface CopilotMessage {
  role: 'user' | 'model';
  content: string;
}

export interface CopilotResponse {
  text: string;
  source: 'gemini_api' | 'unconfigured_notice' | 'api_error';
  isConfigured: boolean;
}

const GEMINI_MODEL = 'gemini-3.6-flash';
const GEMINI_TIMEOUT = 50000;

export async function askGeminiCopilot(
  userQuery: string,
  airData: AirQualityPayload,
  profile?: HouseholdProfile,
  conversationHistory: CopilotMessage[] = []
): Promise<CopilotResponse> {

  const apiKey = process.env.GEMINI_API_KEY;

  // Check API configuration
  if (
    !apiKey ||
    apiKey.trim() === '' ||
    apiKey === 'YOUR_GEMINI_API_KEY_HERE'
  ) {
    return {
      text: 'Google Gemini AI Assistant is currently unconfigured. Please configure GEMINI_API_KEY in your server environment.',
      source: 'unconfigured_notice',
      isConfigured: false,
    };
  }

  // Verified environmental context
  const currentPm25 = airData.current.pollutants.pm2_5;
  const currentPm10 = airData.current.pollutants.pm10;
  const aqiVal = airData.current.aqi.aqiValue;
  const aqiCat = airData.current.aqi.category;
  const primaryPollutant = airData.current.aqi.primaryPollutant;
  const location = airData.location.name;

  const cleanestWindow =
    airData.cleanAirWindows[0]?.displayRange || 'Unavailable';

  const householdContext = profile
    ? `
Household Context:
- Children Present: ${profile.vulnerabilities.hasChildren}
- Elderly Present: ${profile.vulnerabilities.hasElderly}
- Respiratory Sensitivity: ${profile.vulnerabilities.hasRespiratorySensitive}
- Cardiovascular Sensitivity: ${profile.vulnerabilities.hasCardiovascularSensitive}
- Primary Commute: ${profile.commuteHabits.primaryMode}
- Commute Duration: ${profile.commuteHabits.typicalDurationMinutes} minutes
- Air Purifier: ${profile.homeEnvironment.hasAirPurifier}
- Kitchen Setup: ${profile.homeEnvironment.cookingArrangement}
- Kitchen Exhaust: ${profile.homeEnvironment.hasKitchenExhaust}
`
    : 'Standard urban household.';

  const systemInstruction = `
You are AEROVA AirCopilot, an expert urban air-quality
and daily routine assistant.

Your purpose is to help urban households make practical,
informed decisions about air pollution.

CURRENT ENVIRONMENTAL DATA:
- Location: ${location}
- PM2.5: ${currentPm25} µg/m³
- PM10: ${currentPm10} µg/m³
- AQI: ${aqiVal}
- AQI Category: ${aqiCat}
- Primary Pollutant: ${primaryPollutant}
- Lower-Pollution Window: ${cleanestWindow}

${householdContext}

IMPORTANT RULES:

1. Use the supplied air-quality data when answering.
2. Never invent live measurements or environmental conditions.
3. Never claim an activity is completely safe during elevated pollution.
4. Give practical, realistic harm-reduction advice.
5. Consider household vulnerabilities when relevant.
6. Never diagnose medical conditions or prescribe medication.
7. Recommend consulting a qualified physician for medical symptoms.
8. Clearly distinguish outdoor measurements from indoor air quality.
9. Do not invent clean-air windows if data is unavailable.

RESPONSE FORMAT:

- Give a direct answer first.
- Use short headings and readable bullet points.
- Explain the reasoning behind recommendations.
- Prefer concise but complete answers.
- Keep normal answers around 100-180 words.
- Finish every sentence and bullet point.
- Never intentionally end mid-sentence.
- Do not repeat the entire environmental dataset unnecessarily.
`;

  // Build conversation history
  const contents = [
    ...conversationHistory.slice(-8).map((message) => ({
      role: message.role,
      parts: [{ text: message.content }],
    })),
    {
      role: 'user',
      parts: [{ text: userQuery }],
    },
  ];

  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    GEMINI_TIMEOUT
  );

  try {
    console.log('AEROVA: Starting Gemini request');

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents,
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: 1500,
        },
      }),
    });

    const data = await response.json();

    // Handle Google API errors
    if (!response.ok) {
      console.error(
        'Gemini API HTTP error:',
        response.status,
        data.error?.message
      );

      return {
        text: `Gemini API Error (${response.status}): ${
          data.error?.message || 'Unable to process your request.'
        }`,
        source: 'api_error',
        isConfigured: false,
      };
    }

    const candidate = data.candidates?.[0];

    // Collect every returned text part
    const candidateText = candidate?.content?.parts
      ?.map((part: { text?: string }) => part.text || '')
      .join('')
      .trim();

    console.log(
      'AEROVA Gemini finish reason:',
      candidate?.finishReason
    );

    console.log(
      'AEROVA Gemini response length:',
      candidateText?.length || 0
    );

    // Handle empty or blocked responses
    if (!candidateText) {
      console.error(
        'Gemini returned no text:',
        candidate?.finishReason,
        data.promptFeedback
      );

      return {
        text: 'AEROVA could not generate a response. Please try asking your question again.',
        source: 'api_error',
        isConfigured: true,
      };
    }

    // Detect output truncation
    if (candidate.finishReason === 'MAX_TOKENS') {
      console.warn(
        'Gemini reached the maximum output token limit.'
      );
    }

    if (candidate.finishReason === 'SAFETY') {
      return {
        text: 'Your question could not be answered because it triggered a safety restriction. Please rephrase it.',
        source: 'api_error',
        isConfigured: true,
      };
    }

    return {
      text: candidateText,
      source: 'gemini_api',
      isConfigured: true,
    };

  } catch (error: unknown) {

    const err = error as Error;

    console.error(
      'AEROVA Gemini request failed:',
      err.name,
      err.message
    );

    if (err.name === 'AbortError') {
      return {
        text: 'AEROVA AI is taking longer than expected. Please try again.',
        source: 'api_error',
        isConfigured: true,
      };
    }

    return {
      text: 'AEROVA could not connect to Gemini. Please try again shortly.',
      source: 'api_error',
      isConfigured: true,
    };

  } finally {
    clearTimeout(timeout);
  }
}
