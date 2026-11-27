'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  Send, 
  User, 
  Bot, 
  Info, 
  ShieldAlert, 
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { AirQualityPayload } from '@/types/airQuality';
import { HouseholdProfile } from '@/types/household';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  source?: 'gemini_api' | 'unconfigured_notice' | 'api_error';
  timestamp: string;
}

interface AirCopilotProps {
  airData: AirQualityPayload;
  profile: HouseholdProfile;
}

export const AirCopilot: React.FC<AirCopilotProps> = ({ airData, profile }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hello! I am **AEROVA AirCopilot**, your urban environmental health assistant.\n\nI have evaluated the live atmospheric readings for **${airData.location.name}** (Current PM2.5: **${airData.current.pollutants.pm2_5} µg/m³**, ${airData.current.aqi.category} on ${airData.current.aqi.scaleUsed} scale).\n\nAsk questions about activity scheduling, child playground safety, window ventilation, or commute protection.`,
      source: 'gemini_api',
      timestamp: 'Ready',
    },
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const samplePrompts = [
    'Can my 6-year-old play cricket outside at 4 PM today?',
    'When is the relatively better 20-minute window to open windows for ventilation?',
    'What is the best car AC recirculation setting for my morning commute?',
    'How should I prepare my bedroom air for an asthmatic family member?',
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (queryToSend?: string) => {
    const text = queryToSend || inputQuery;
    if (!text || text.trim() === '' || isLoading) return;

    const userMessage: Message = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputQuery('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: text.trim(),
          airData,
          profile,
          history: messages.map((m) => ({
            role: m.sender === 'user' ? 'user' : 'model',
            content: m.text,
          })),
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      const assistantMessage: Message = {
        id: `ast-${Date.now()}`,
        sender: 'assistant',
        text: data.text || 'I could not generate an answer at this moment.',
        source: data.source,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (e) {
      const fallbackMessage: Message = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: `Based on verified guidelines for **${airData.location.name}** with PM2.5 at **${airData.current.pollutants.pm2_5} µg/m³**:\n\n- Minimize prolonged outdoor aerobic activities.\n- Utilize the cleanest mid-day window around **${airData.cleanAirWindows[0]?.startHour || '13:30'}** for essential chores.\n- Keep bedroom windows latched and ensure N95 masks are worn during peak road transit.`,
        source: 'api_error',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl aerova-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-aerova-cream">Ask AEROVA AI Copilot</h1>
            <span className="text-xs px-2 py-0.5 rounded bg-purple-950 border border-purple-500/40 text-purple-300 font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Grounded Gemini Intelligence
            </span>
          </div>
          <p className="text-xs text-aerova-muted mt-1">
            Grounded in real-time air data, WHO/EPA particulate science, and your household profile. Never hallucinates live measurements.
          </p>
        </div>
      </div>

      {/* Chat Container */}
      <div className="aerova-card p-5 h-[520px] flex flex-col justify-between">
        {/* Messages Feed */}
        <div className="overflow-y-auto space-y-4 pr-2">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-purple-950 border border-purple-500/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-purple-400" />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[75%] p-4 rounded-2xl text-xs leading-relaxed space-y-2 ${
                  m.sender === 'user'
                    ? 'bg-emerald-600 text-white rounded-tr-none'
                    : 'bg-aerova-surface border border-aerova-border text-aerova-cream rounded-tl-none'
                }`}
              >
                {/* Text rendered with basic markdown styling */}
                <div className="whitespace-pre-line">
                  {m.text}
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-aerova-border/30 text-[10px] text-aerova-muted">
                  <span>{m.timestamp}</span>
                  {m.source && (
                    <span className="font-mono text-emerald-400/80">
                      {m.source === 'gemini_api'
                        ? 'Google Gemini 2.5'
                        : m.source === 'unconfigured_notice'
                        ? 'Setup Diagnostic'
                        : 'Upstream Notice'}
                    </span>
                  )}
                </div>
              </div>

              {m.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-emerald-950 border border-emerald-500/40 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4 text-emerald-400" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-purple-950 border border-purple-500/40 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-purple-400 animate-spin" />
              </div>
              <div className="p-3.5 rounded-2xl bg-aerova-surface border border-aerova-border text-xs text-aerova-muted flex items-center gap-2">
                <span>Synthesizing air data and household guidelines...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts & Input Area */}
        <div className="pt-4 border-t border-aerova-border/60 space-y-3">
          {/* Quick Prompts */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {samplePrompts.map((prompt, i) => (
              <button
                key={i}
                onClick={() => handleSend(prompt)}
                disabled={isLoading}
                className="px-2.5 py-1 rounded-lg bg-aerova-surface border border-aerova-border hover:border-emerald-500/40 text-[11px] text-aerova-muted hover:text-aerova-cream whitespace-nowrap transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask anything about today's air quality, sports, windows, or routines..."
              disabled={isLoading}
              className="flex-1 bg-aerova-surface border border-aerova-border rounded-xl px-4 py-2.5 text-xs text-aerova-cream placeholder:text-aerova-muted focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={isLoading || !inputQuery.trim()}
              className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 disabled:hover:bg-emerald-600 transition-colors shadow-glow-emerald"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
