import { describe, it, expect } from 'vitest';
import { askGeminiCopilot } from '../../src/lib/gemini/client';
import { generateRealisticDemoData } from '../../src/lib/aqi/demoData';
import { INITIAL_HOUSEHOLD_PROFILE } from '../../src/lib/storage/localStorage';

describe('Gemini AI Assistant & Security Handling', () => {
  const demoData = generateRealisticDemoData('Delhi', 28.6, 77.2);

  it('clearly explains when Gemini credentials are unconfigured without faking live AI text', async () => {
    // Ensure GEMINI_API_KEY is unset or placeholder
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const response = await askGeminiCopilot('Can my child play cricket?', demoData, INITIAL_HOUSEHOLD_PROFILE);

    expect(response.isConfigured).toBe(false);
    expect(response.source).toBe('unconfigured_notice');
    expect(response.text).toContain('Google Gemini AI Assistant is currently unconfigured');
    expect(response.text).toContain('GEMINI_API_KEY');

    // Restore original key
    if (originalKey) {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it('never leaks API keys into returned error objects or text', async () => {
    process.env.GEMINI_API_KEY = 'test_secret_key_12345';
    // Test with dummy key to trigger error handling
    const response = await askGeminiCopilot('Test query', demoData);

    // Text must not expose the raw key string
    expect(response.text).not.toContain('test_secret_key_12345');

    delete process.env.GEMINI_API_KEY;
  });
});
