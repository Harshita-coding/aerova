'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Sparkles, Send, User, Bot, Info, RefreshCw } from 'lucide-react';
import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';
import { MessageContent } from './MessageContent';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  source?: 'gemini_api' | 'unconfigured_notice' | 'api_error';
  /** True when the model hit its output limit, so the answer may end abruptly. */
  truncated?: boolean;
  /** Messages that are errors/notices are shown but never sent back to the model as history. */
  excludeFromHistory?: boolean;
  /** The question that failed, so it can be retried. */
  retryQuery?: string;
  timestamp: string;
}

interface AirCopilotProps {
  airData: AirQualityPayload;
  profile: HouseholdProfile;
}

const SAMPLE_PROMPTS = [
  'Can my 6-year-old play cricket outside at 4 PM today?',
  'When is the relatively better 20-minute window to open windows for ventilation?',
  'What is the best car AC recirculation setting for my morning commute?',
  'How should I prepare my bedroom air for an asthmatic family member?',
];

const SOURCE_LABEL: Record<NonNullable<Message['source']>, string> = {
  gemini_api: 'Google Gemini',
  unconfigured_notice: 'Setup Diagnostic',
  api_error: 'Service Notice',
};

const now = (): string => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const AirCopilot: React.FC<AirCopilotProps> = ({ airData, profile }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const isSample = airData.dataSource.isDemoFallback;

  // The request carries only what the assistant needs: no coordinates, names of household
  // members or saved locations.
  const context = useMemo(
    () => ({
      airData: {
        location: { name: airData.location.name },
        dataSource: {
          isDemoFallback: airData.dataSource.isDemoFallback,
          provider: airData.dataSource.provider,
          observedAt: airData.dataSource.observedAt,
          timezone: airData.dataSource.timezone,
        },
        current: airData.current,
        hourly: airData.hourly.map((h) => ({ hourLabel: h.hourLabel, pm2_5: h.pm2_5 })),
        cleanAirWindows: airData.cleanAirWindows,
      },
      profile: {
        vulnerabilities: profile.vulnerabilities,
        commuteHabits: { primaryMode: profile.commuteHabits.primaryMode, typicalDurationMinutes: profile.commuteHabits.typicalDurationMinutes },
        homeEnvironment: {
          hasAirPurifier: profile.homeEnvironment.hasAirPurifier,
          cookingArrangement: profile.homeEnvironment.cookingArrangement,
          hasKitchenExhaust: profile.homeEnvironment.hasKitchenExhaust,
        },
      },
    }),
    [airData, profile]
  );

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    endRef.current?.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  }, [messages, isLoading]);

  const handleSend = useCallback(
    async (queryToSend?: string) => {
      const text = (queryToSend ?? inputQuery).trim();
      if (!text || isLoading) return;

      // Only genuine conversation turns are sent as history (not errors or notices).
      const history = messages
        .filter((m) => !m.excludeFromHistory)
        .slice(-16)
        .map((m) => ({ role: m.sender === 'user' ? 'user' : 'model', content: m.text }));

      setMessages((prev) => [...prev, { id: `usr-${Date.now()}`, sender: 'user', text, timestamp: now() }]);
      setInputQuery('');
      setIsLoading(true);

      const failure = (message: string): Message => ({
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: message,
        source: 'api_error',
        excludeFromHistory: true,
        retryQuery: text,
        timestamp: now(),
      });

      try {
        const res = await fetch('/api/copilot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: text, ...context, history }),
        });

        if (!res.ok) {
          // Server errors carry a safe, generic message (e.g. rate limiting).
          let message = 'AEROVA could not answer right now. Please try again in a moment.';
          try {
            const body = (await res.json()) as { error?: unknown };
            if (typeof body.error === 'string' && res.status < 500) message = body.error;
          } catch {
            /* keep the generic message */
          }
          setMessages((prev) => [...prev, failure(message)]);
          return;
        }

        const data = (await res.json()) as Partial<Message> & { text?: string };
        const isDelivered = data.source === 'gemini_api';
        setMessages((prev) => [
          ...prev,
          {
            id: `ast-${Date.now()}`,
            sender: 'assistant',
            text: data.text || 'I could not generate an answer at this moment.',
            source: data.source,
            truncated: Boolean(data.truncated),
            excludeFromHistory: !isDelivered,
            retryQuery: data.source === 'api_error' ? text : undefined,
            timestamp: now(),
          },
        ]);
      } catch {
        setMessages((prev) => [...prev, failure('AEROVA could not reach the assistant. Check your connection and try again.')]);
      } finally {
        setIsLoading(false);
      }
    },
    [context, inputQuery, isLoading, messages]
  );

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl aerova-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-aerova-cream">Ask AEROVA AI Copilot</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-purple-950 border border-purple-500/40 text-purple-300 font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Powered by Google Gemini
            </span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Answers use the outdoor readings and forecast shown in AEROVA plus your household profile. It cannot see indoor air, and it is not medical advice.
          </p>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-aerova-surface border border-aerova-border flex items-start gap-2.5 text-[11px] text-aerova-muted">
        <Info className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Your question, the readings shown here and your household health flags (children, elderly, respiratory/cardiovascular sensitivity) are sent to
          Google Gemini to generate each answer. Saved locations and member names are not sent.
          {isSample && <strong className="text-amber-300"> You are currently using simulated sample data, so answers are illustrative only.</strong>}
        </span>
      </div>

      <div className="aerova-card p-5 h-[520px] flex flex-col justify-between">
        <div role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation with AEROVA AirCopilot" className="overflow-y-auto space-y-4 pr-2">
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-xl bg-purple-950 border border-purple-500/40 flex items-center justify-center shrink-0 mt-0.5">
              <Bot className="w-4 h-4 text-purple-400" aria-hidden="true" />
            </div>
            <div className="max-w-[85%] sm:max-w-[75%] p-4 rounded-2xl rounded-tl-none text-xs leading-relaxed bg-aerova-surface border border-aerova-border text-aerova-cream space-y-2">
              <p>
                Hello! I am <strong>AEROVA AirCopilot</strong>, your urban air-quality assistant.
              </p>
              <p>
                {isSample ? 'Using simulated sample data' : 'Using the latest forecast'} for <strong>{airData.location.name}</strong>: PM2.5{' '}
                <strong>{airData.current.pollutants.pm2_5} µg/m³</strong>, {airData.current.aqi.category} on the {airData.current.aqi.scaleUsed} scale.
              </p>
              <p>Ask about activity timing, children&apos;s outdoor play, window ventilation, or commute protection.</p>
            </div>
          </div>

          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-purple-950 border border-purple-500/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-purple-400" aria-hidden="true" />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[75%] p-4 rounded-2xl text-xs leading-relaxed space-y-2 ${
                  m.sender === 'user'
                    ? 'bg-emerald-700 text-white rounded-tr-none'
                    : 'bg-aerova-surface border border-aerova-border text-aerova-cream rounded-tl-none'
                }`}
              >
                <span className="sr-only">{m.sender === 'user' ? 'You said:' : 'AEROVA replied:'}</span>
                {m.sender === 'assistant' ? <MessageContent text={m.text} /> : <p className="whitespace-pre-line">{m.text}</p>}

                {m.truncated && (
                  <p className="text-[11px] text-amber-300">This answer may be incomplete. Ask me to continue or to answer more briefly.</p>
                )}

                {m.retryQuery && (
                  <button
                    type="button"
                    onClick={() => handleSend(m.retryQuery)}
                    disabled={isLoading}
                    className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 hover:text-white underline disabled:opacity-50"
                  >
                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    Try again
                  </button>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-aerova-border/30 text-[10px] text-aerova-muted">
                  <span>{m.timestamp}</span>
                  {m.source && <span className="font-mono text-emerald-400/80">{SOURCE_LABEL[m.source]}</span>}
                </div>
              </div>

              {m.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-emerald-950 border border-emerald-500/40 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3" role="status">
              <div className="w-8 h-8 rounded-xl bg-purple-950 border border-purple-500/40 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-purple-400 animate-spin" aria-hidden="true" />
              </div>
              <div className="p-3.5 rounded-2xl bg-aerova-surface border border-aerova-border text-xs text-aerova-muted">
                Synthesizing air data and household guidelines...
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        <div className="pt-4 border-t border-aerova-border/60 space-y-3">
          <div role="group" aria-label="Suggested questions" className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {SAMPLE_PROMPTS.map((prompt) => (
              <button
                type="button"
                key={prompt}
                onClick={() => handleSend(prompt)}
                disabled={isLoading}
                className="px-2.5 py-1 rounded-lg bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-[11px] text-aerova-muted hover:text-aerova-cream whitespace-nowrap transition-colors disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor={inputId} className="sr-only">
              Your question for AEROVA AirCopilot
            </label>
            <input
              id={inputId}
              type="text"
              value={inputQuery}
              maxLength={1000}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask anything about today's air quality, sports, windows, or routines..."
              disabled={isLoading}
              className="flex-1 bg-aerova-surface border border-aerova-border rounded-xl px-4 py-2.5 text-xs text-aerova-cream placeholder:text-aerova-muted focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              aria-label="Send question"
              disabled={isLoading || !inputQuery.trim()}
              className="p-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-700 text-white disabled:opacity-40 disabled:hover:bg-emerald-700 transition-colors shadow-glow-emerald"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
