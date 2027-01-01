import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Send } from 'lucide-react';
import { AssistantMessage, NavPage } from '../types/finance';
import {
  answerFinancialQuestion,
  AssistantContext,
  STARTER_PROMPTS,
} from '../utils/assistant';
import { formatINR } from '../utils/format';

interface AssistantPageProps {
  context: AssistantContext;
  onNavigate: (page: NavPage) => void;
}

function createWelcomeMessage(ctx: AssistantContext): AssistantMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    timestamp: 'Now',
    text: `Ask anything about your finances — I query your live FinPilot ledger, subscriptions, goals, Safe-to-Spend, and Money Weather directly on this device with no external APIs required. Right now your Safe-to-Spend is ${formatINR(ctx.safeToSpend.totalSafe)} and your Money Weather is ${ctx.weather.condition} (${ctx.weather.score}/100).`,
    followUps: [
      'Give me a December financial summary',
      'What are my biggest money leaks?',
      'Can I afford a ₹25,000 phone right now?',
      'Compare December and November spending',
    ],
  };
}

export const AssistantPage: React.FC<AssistantPageProps> = ({ context, onNavigate }) => {
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [
    createWelcomeMessage(context),
  ]);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const sendQuestion = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const now = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: now,
    };

    const reply = answerFinancialQuestion(trimmed, context);
    setMessages((prev) => [...prev, userMsg, reply]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleReset = () => {
    setMessages([createWelcomeMessage(context)]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
            AI Financial Assistant
          </h1>
          <p className="mt-1 text-[14px] text-slate-500">
            Instant answers grounded in your actual transactions, bills, goals, and cash flow — runs privately in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New conversation</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Chat Thread (8) */}
        <section className="lg:col-span-8 flex flex-col rounded-xl border border-slate-200 bg-white h-[calc(100vh-230px)] min-h-[520px] max-h-[760px]">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div className="mb-1 text-[11px] text-slate-400">
                  {m.role === 'user' ? 'You' : 'FinPilot'} · {m.timestamp}
                </div>

                {m.role === 'user' ? (
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-slate-900 px-4 py-2.5 text-[14px] text-white leading-relaxed">
                    {m.text}
                  </div>
                ) : (
                  <div className="w-full space-y-3.5 rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50/50 p-4 sm:p-5">
                    <p className="text-[14px] text-slate-800 leading-relaxed">{m.text}</p>

                    {m.metrics && m.metrics.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-200/80 pt-3.5">
                        {m.metrics.map((metric) => (
                          <div key={metric.label}>
                            <p className="text-[11px] text-slate-500">{metric.label}</p>
                            <p
                              className={`num mt-0.5 text-[16px] font-semibold ${
                                metric.tone === 'positive'
                                  ? 'text-emerald-700'
                                  : metric.tone === 'warning'
                                  ? 'text-amber-700'
                                  : metric.tone === 'negative'
                                  ? 'text-red-600'
                                  : 'text-slate-900'
                              }`}
                            >
                              {metric.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.rows && m.rows.length > 0 && (
                      <div className="border-t border-slate-200/80 pt-3">
                        {m.rowsTitle && (
                          <p className="mb-2 text-[12px] font-medium text-slate-500">
                            {m.rowsTitle}
                          </p>
                        )}
                        <div className="divide-y divide-slate-200/70 text-[13px]">
                          {m.rows.map((row, idx) => (
                            <div
                              key={`${row.label}-${idx}`}
                              className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-medium text-slate-800">{row.label}</p>
                                {row.detail && (
                                  <p className="truncate text-[12px] text-slate-500">{row.detail}</p>
                                )}
                              </div>
                              <span className="num font-medium text-slate-900 whitespace-nowrap shrink-0">
                                {row.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {m.navigateTo && (
                      <div className="border-t border-slate-200/80 pt-3">
                        <button
                          type="button"
                          onClick={() => onNavigate(m.navigateTo!.page)}
                          className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700 hover:text-emerald-800"
                        >
                          <span>{m.navigateTo.label}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {m.followUps && m.followUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.followUps.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => sendQuestion(prompt)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 hover:border-emerald-600 hover:text-emerald-700 transition-colors text-left"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3.5 rounded-b-xl"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about spending, affordability, Swiggy, leaks, goals..."
              aria-label="Ask FinPilot a financial question"
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#065F46] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Ask</span>
            </button>
          </form>
        </section>

        {/* Prompt Directory Sidebar (4) */}
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-slate-900">
              Suggested questions
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Every response reads your latest added transactions and edits.
            </p>
          </div>
          <ul className="divide-y divide-slate-100">
            {STARTER_PROMPTS.map((prompt) => (
              <li key={prompt}>
                <button
                  type="button"
                  onClick={() => sendQuestion(prompt)}
                  className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-[13px] text-slate-700 hover:text-emerald-700 transition-colors"
                >
                  <span>{prompt}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
};
