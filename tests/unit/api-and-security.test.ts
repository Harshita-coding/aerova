import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { askGeminiCopilot } from '../../src/lib/gemini/client';
import { INITIAL_HOUSEHOLD_PROFILE } from '../../src/lib/storage/localStorage';
import { samplePayload } from '../helpers/fixtures';

const KEY = 'test_secret_key_12345';
const data = samplePayload();

function geminiReply(body: unknown, init: { status?: number } = {}) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status: init.status ?? 200, headers: { 'Content-Type': 'application/json' } })
  );
}

describe('Gemini client', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
  });

  it('reports a clear notice, without faking AI text, when no key is configured', async () => {
    delete process.env.GEMINI_API_KEY;
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const res = await askGeminiCopilot('hi', data, INITIAL_HOUSEHOLD_PROFILE);
    expect(res.source).toBe('unconfigured_notice');
    expect(res.isConfigured).toBe(false);
    expect(res.text).toContain('GEMINI_API_KEY');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('treats the .env.example placeholder as unconfigured', async () => {
    process.env.GEMINI_API_KEY = 'YOUR_GEMINI_API_KEY_HERE';
    expect((await askGeminiCopilot('hi', data)).source).toBe('unconfigured_notice');
  });

  it('sends the key only in a header and returns the model text', async () => {
    process.env.GEMINI_API_KEY = KEY;
    const fetchMock = geminiReply({ candidates: [{ content: { parts: [{ text: 'Part A. ' }, { text: 'Part B.' }] }, finishReason: 'STOP' }] });
    vi.stubGlobal('fetch', fetchMock);
    const res = await askGeminiCopilot('Can I walk?', data, INITIAL_HOUSEHOLD_PROFILE, [
      { role: 'user', content: 'earlier' },
      { role: 'model', content: 'reply' },
    ]);
    expect(res).toMatchObject({ text: 'Part A. Part B.', source: 'gemini_api', isConfigured: true });
    expect(res.truncated).toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).not.toContain(KEY);
    expect(init.headers['x-goog-api-key']).toBe(KEY);
    expect(init.body).not.toContain(KEY);
    const body = JSON.parse(init.body);
    expect(body.generationConfig).toEqual({ temperature: 0.25, maxOutputTokens: 1500 });
    expect(body.contents[body.contents.length - 1]).toEqual({ role: 'user', parts: [{ text: 'Can I walk?' }] });
  });

  it('flags truncated answers instead of presenting them as complete', async () => {
    process.env.GEMINI_API_KEY = KEY;
    vi.stubGlobal('fetch', geminiReply({ candidates: [{ content: { parts: [{ text: 'Cut off mid' }] }, finishReason: 'MAX_TOKENS' }] }));
    const res = await askGeminiCopilot('q', data);
    expect(res.truncated).toBe(true);
    expect(res.source).toBe('gemini_api');
  });

  it('never forwards upstream error details or the key to the caller', async () => {
    process.env.GEMINI_API_KEY = KEY;
    vi.stubGlobal('fetch', geminiReply({ error: { message: `API key ${KEY} is invalid for project secret-project-42` } }, { status: 400 }));
    const res = await askGeminiCopilot('q', data);
    expect(res.source).toBe('api_error');
    expect(res.text).not.toContain(KEY);
    expect(res.text).not.toContain('secret-project-42');
    const logged = JSON.stringify((console.error as unknown as { mock: { calls: unknown[] } }).mock.calls);
    expect(logged).not.toContain(KEY);
  });

  it('maps rate limiting (429) to a friendly busy message', async () => {
    process.env.GEMINI_API_KEY = KEY;
    vi.stubGlobal('fetch', geminiReply({ error: { message: 'quota' } }, { status: 429 }));
    expect((await askGeminiCopilot('q', data)).text).toContain('lot of requests');
  });

  it('handles non-JSON upstream bodies', async () => {
    process.env.GEMINI_API_KEY = KEY;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 })));
    const res = await askGeminiCopilot('q', data);
    expect(res.source).toBe('api_error');
    expect(res.text).not.toContain('html');
  });

  it('reports safety blocks even when no text is returned', async () => {
    process.env.GEMINI_API_KEY = KEY;
    vi.stubGlobal('fetch', geminiReply({ candidates: [{ finishReason: 'SAFETY' }] }));
    expect((await askGeminiCopilot('q', data)).text).toContain('safety restriction');
  });

  it('handles empty responses and timeouts', async () => {
    process.env.GEMINI_API_KEY = KEY;
    vi.stubGlobal('fetch', geminiReply({ candidates: [{ content: { parts: [] }, finishReason: 'STOP' }] }));
    expect((await askGeminiCopilot('q', data)).text).toContain('could not generate');

    const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abort));
    expect((await askGeminiCopilot('q', data)).text).toContain('longer than expected');

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    expect((await askGeminiCopilot('q', data)).text).toContain('could not connect');
  });
});
