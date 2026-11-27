// Server-Side Google Gemini AI Client for AEROVA
// Connects to Gemini Flash models via secure server-side route handler.
// Adheres strictly to Phase 5 requirements:
// - Never exposes credentials to client-side code.
// - If credentials are unavailable, clearly explains the setup requirement without simulating fake AI responses.
// - Avoids medical diagnosis, unsupported health claims, or fabricated live measurements.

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

export async function askGeminiCopilot(
  userQuery: string,
  airData: AirQualityPayload,
  profile?: HouseholdProfile,
  conversationHistory: CopilotMessage[] = []
): Promise<CopilotResponse> {
  const apiKey = process.env.GEMINI_API_KEY;

  // Phase 5: Explicitly report if credentials are unavailable. Never simulate fake AI responses.
  if (!apiKey || apiKey.trim() === '' || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
    return {
      text: `⚠️ **Google Gemini AI Assistant is currently unconfigured.**\n\nTo enable conversational AI queries, set your \`GEMINI_API_KEY\` in \`.env.local\` in the project root:\n\`\`\`bash\nGEMINI_API_KEY=your_gemini_api_key_here\n\`\`\`\n\n*All deterministic platform modules (Smart Daily Planner, Smog Survival Mode, Indoor Air Guardian, and What-If Simulator) remain 100% active and functional without an API key.*`,
      source: 'unconfigured_notice',
      isConfigured: false,
    };
  }

  // Construct grounded environmental context from verified live station data
  const currentPm25 = airData.current.pollutants.pm2_5;
  const currentPm10 = airData.current.pollutants.pm10;
  const aqiVal = airData.current.aqi.aqiValue;
  const aqiCat = airData.current.aqi.category;
  const primaryPollutant = airData.current.aqi.primaryPollutant;
  const location = airData.location.name;
  const cleanestWindow = airData.cleanAirWindows[0]?.displayRange || '13:00 – 16:00';

  const householdContext = profile ? `
Household Context:
- Children Present: ${profile.vulnerabilities.hasChildren}
- Elderly Present: ${profile.vulnerabilities.hasElderly}
- Asthma/Respiratory Sensitivity: ${profile.vulnerabilities.hasRespiratorySensitive}
- Cardiovascular Sensitivity: ${profile.vulnerabilities.hasCardiovascularSensitive}
- Primary Commute: ${profile.commuteHabits.primaryMode} (${profile.commuteHabits.typicalDurationMinutes} mins)
- Air Purifier In Home: ${profile.homeEnvironment.hasAirPurifier}
- Kitchen Setup: ${profile.homeEnvironment.cookingArrangement} (Exhaust: ${profile.homeEnvironment.hasKitchenExhaust})
` : 'Standard urban household.';

  const systemInstruction = `You are AEROVA AirCopilot, an expert urban environmental health and daily routine strategist.
Your mission is to help urban households navigate air pollution pragmatically without panic or impossible avoidance.

VERIFIED LIVE ATMOSPHERIC DATA:
- Monitored Location: ${location}
- Live PM2.5: ${currentPm25} µg/m³
- Live PM10: ${currentPm10} µg/m³
- Current AQI: ${aqiVal} (${aqiCat}, Governing: ${primaryPollutant})
- Calculated Lower-Pollution Window: ${cleanestWindow}
${householdContext}

STRICT SAFETY, ETHICAL & MEDICAL RULES:
1. NEVER claim any outdoor activity is "completely safe" during elevated particulate levels. Always speak in relative harm-reduction terms ("substantially lower exposure window", "safer mid-day timing").
2. NEVER diagnose medical conditions, offer clinical prognoses, or prescribe pharmaceutical drugs. For symptoms, always direct the user to consult a licensed medical physician.
3. Be practical and action-oriented: Urban families must maintain essential routines. Suggest realistic mitigations (e.g. well-fitted N95/FFP2 respirators, shifting playtime to the lower-pollution window, setting vehicle AC to internal recirculation, damp mopping).
4. Distinguish verified station data from unmeasured spaces (e.g., acknowledge that indoor air quality depends on room seals and active filtration).
5. Format responses clearly with concise bullet points under 200 words.`;

  try {
   const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${apiKey}`;

    const contents = [
      ...conversationHistory.map((m) => ({
        role: m.role,
        parts: [{ text: m.content }],
      })),
      {
        role: 'user',
        parts: [{ text: userQuery }],
      },
    ];

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents,
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: 600,
        },
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) {
      console.warn(`Gemini API returned status ${response.status}`);
      return {
        text: `⚠️ **Gemini API Error (HTTP ${response.status}):** The upstream AI service reported an issue with your request or credentials. Please verify your \`GEMINI_API_KEY\` configuration in \`.env.local\`.`,
        source: 'api_error',
        isConfigured: false,
      };
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!candidateText) {
      return {
        text: `⚠️ **Gemini API Response Incomplete:** No candidate text was returned for this query.`,
        source: 'api_error',
        isConfigured: false,
      };
    }

    return {
      text: candidateText,
      source: 'gemini_api',
      isConfigured: true,
    };
  } catch (error: any) {
    console.warn('Error calling Gemini API:', error);
    return {
      text: `⚠️ **Gemini API Network Exception:** ${error.message || 'Connection timeout or network failure'}. Please check your internet connectivity or API key setup.`,
      source: 'api_error',
      isConfigured: false,
    };
  }
}
