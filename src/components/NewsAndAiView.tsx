import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import {
  AlertTriangle,
  Bot,
  Calendar,
  Compass,
  ExternalLink,
  Newspaper,
  Play,
  RefreshCw,
  Square,
} from 'lucide-react';
import type {
  AiAnalysisResponse,
  ManagedNewsCategory,
  MarketCalendarEvent,
  MarketQuote,
  NewsArticle,
  NewsCategorySlug,
} from '../types/finance';

interface NewsAndAiViewProps {
  articles: NewsArticle[];
  categories: ManagedNewsCategory[];
  loadingNews: boolean;
  onRefreshNews: () => void;
  calendarEvents: MarketCalendarEvent[];
  quotes: MarketQuote[];
  focusAiOnMount?: boolean;
}

const WORLD_PRESETS = [
  {
    id: 'exchange',
    label: 'Global Financial Exchange Atrium',
    prompt:
      'First-person walking view inside a bright modern global financial exchange atrium with curved glass balconies, sweeping navy steel trusses, soft footsteps on polished stone floor, subtle ambient room acoustics, continuous forward camera motion, no cuts.',
  },
  {
    id: 'bkc',
    label: 'Mumbai Financial District Dusk',
    prompt:
      'First-person gliding camera view along a sleek modern Mumbai financial boulevard at dusk, glass office towers, cool blue architectural lights, soft evening breeze and city traffic ambience, continuous forward glide, no cuts.',
  },
  {
    id: 'datacenter',
    label: 'AI Semiconductor & Cloud Campus',
    prompt:
      'First-person walkthrough inside a futuristic cleanroom AI server corridor with brushed dark metal racks and cool blue edge lighting, gentle footsteps on antistatic flooring, soft ventilation air movement, continuous motion, no cuts.',
  },
];

export const NewsAndAiView: React.FC<NewsAndAiViewProps> = ({
  articles,
  categories,
  loadingNews,
  onRefreshNews,
  calendarEvents,
  quotes,
  focusAiOnMount,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | NewsCategorySlug>('all');
  const [sectionTab, setSectionTab] = useState<'news' | 'ai' | 'calendar' | 'world'>(
    focusAiOnMount ? 'ai' : 'news',
  );

  // AI Market Analysis state
  const [aiQuery, setAiQuery] = useState(
    'Summarize today’s NIFTY 50, NASDAQ, Bitcoin, and Gold market drivers in simple English.',
  );
  const [aiMode, setAiMode] = useState<'grounded' | 'deep'>('grounded');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiAnalysisResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Genie 4 Interactive World state
  const [selectedPreset, setSelectedPreset] = useState(WORLD_PRESETS[0]);
  const [customSteer, setCustomSteer] = useState('');
  const [worldStatus, setWorldStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [worldError, setWorldError] = useState<string | null>(null);
  const [worldSeconds, setWorldSeconds] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const worldControllerRef = useRef<{
    stop: () => Promise<void>;
    sendKey: (
      action: 'key_down' | 'key_up',
      input:
        | 'key_w'
        | 'key_a'
        | 'key_s'
        | 'key_d'
        | 'arrow_up'
        | 'arrow_down'
        | 'arrow_left'
        | 'arrow_right',
    ) => Promise<void>;
    steerWorld: (text: string) => Promise<void>;
  } | null>(null);

  useEffect(() => {
    if (focusAiOnMount) {
      setSectionTab('ai');
    }
  }, [focusAiOnMount]);

  useEffect(() => {
    if (worldStatus !== 'live') return;
    const interval = setInterval(() => {
      setWorldSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [worldStatus]);

  // Cleanup Genie 4 session on unmount to stop billing
  useEffect(() => {
    return () => {
      if (worldControllerRef.current) {
        void worldControllerRef.current.stop();
        worldControllerRef.current = null;
      }
    };
  }, []);

  // Keyboard steering for Genie 4 when live
  useEffect(() => {
    if (worldStatus !== 'live') return;
    const mapKey = (
      code: string,
    ):
      | 'key_w'
      | 'key_a'
      | 'key_s'
      | 'key_d'
      | 'arrow_up'
      | 'arrow_down'
      | 'arrow_left'
      | 'arrow_right'
      | null => {
      switch (code) {
        case 'KeyW':
          return 'key_w';
        case 'KeyA':
          return 'key_a';
        case 'KeyS':
          return 'key_s';
        case 'KeyD':
          return 'key_d';
        case 'ArrowUp':
          return 'arrow_up';
        case 'ArrowDown':
          return 'arrow_down';
        case 'ArrowLeft':
          return 'arrow_left';
        case 'ArrowRight':
          return 'arrow_right';
        default:
          return null;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || document.activeElement?.tagName === 'INPUT') return;
      const mapped = mapKey(e.code);
      if (mapped && worldControllerRef.current) {
        e.preventDefault();
        void worldControllerRef.current.sendKey('key_down', mapped);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = mapKey(e.code);
      if (mapped && worldControllerRef.current) {
        void worldControllerRef.current.sendKey('key_up', mapped);
      }
    };

    const onBlur = () => {
      if (!worldControllerRef.current) return;
      for (const k of ['key_w', 'key_a', 'key_s', 'key_d'] as const) {
        void worldControllerRef.current.sendKey('key_up', k);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [worldStatus]);

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'all') return articles;
    return articles.filter((a) => a.category === selectedCategory);
  }, [articles, selectedCategory]);

  const runAiAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const contextSummary = quotes
        .slice(0, 11)
        .map(
          (q) =>
            `${q.shortName}: ${q.price ?? 'N/A'} (${q.changePercent !== null ? q.changePercent.toFixed(2) + '%' : 'N/A'})`,
        )
        .join(', ');

      const res = await fetch('/api/ai/market-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: aiQuery,
          mode: aiMode,
          contextSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI analysis failed.');
      }
      setAiResult(data as AiAnalysisResponse);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to complete AI analysis.');
    } finally {
      setAiLoading(false);
    }
  };

  const startWorld = async () => {
    if (!videoRef.current) return;
    setWorldStatus('connecting');
    setWorldError(null);
    setWorldSeconds(0);

    try {
      const tokenRes = await fetch('/api/ai/genie-token', { method: 'POST' });
      const tokenJson = await tokenRes.json();
      if (!tokenRes.ok || !tokenJson.authToken || !tokenJson.interactionId) {
        throw new Error(
          tokenJson.error ||
            'Unable to start Genie 4 world session. Ensure a billing-enabled GEMINI_API_KEY is selected in Settings > Secrets.',
        );
      }

      const clientAi = new GoogleGenAI({
        apiKey: tokenJson.authToken,
        apiVersion: 'v1beta',
      });

      const session = await clientAi.interactions.connect(tokenJson.interactionId, {
        transport: 'webrtc',
      });
      session.transport.setVideoElement(videoRef.current);

      const ended = (async () => {
        try {
          for await (const event of session.receive()) {
            if (event.event_type === 'error') {
              setWorldError(event.error?.message ?? 'Genie 4 session error.');
              setWorldStatus('error');
            } else if (event.event_type === 'interaction.completed') {
              setWorldStatus('idle');
            }
          }
        } catch (err) {
          setWorldError(err instanceof Error ? err.message : String(err));
          setWorldStatus('error');
        }
      })();

      await session.send({
        event_type: 'world_setup',
        world_prompt: { text: selectedPreset.prompt },
      });

      let cooldownUntil = 0;
      const sendKey = (
        action: 'key_down' | 'key_up',
        input:
          | 'key_w'
          | 'key_a'
          | 'key_s'
          | 'key_d'
          | 'arrow_up'
          | 'arrow_down'
          | 'arrow_left'
          | 'arrow_right',
      ) => session.send({ event_type: 'user_action', action, input });

      const steerWorld = async (text: string) => {
        if (Date.now() < cooldownUntil || !text.trim()) return;
        cooldownUntil = Date.now() + 2000;
        for (let i = 0; i < 10; i++) {
          await session.send(text.trim());
          await new Promise((r) => setTimeout(r, 150));
        }
      };

      const stop = async () => {
        try {
          await session.complete();
          await ended;
        } catch {
          session.detach();
        }
      };

      worldControllerRef.current = { stop, sendKey, steerWorld };
      setWorldStatus('live');
    } catch (err) {
      setWorldError(err instanceof Error ? err.message : 'Unable to launch Genie 4 world.');
      setWorldStatus('error');
    }
  };

  const stopWorld = async () => {
    if (worldControllerRef.current) {
      await worldControllerRef.current.stop();
      worldControllerRef.current = null;
    }
    setWorldStatus('idle');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            News, AI Analysis & Market Calendar
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Indian & global finance, trending tech, Search-grounded AI research, and interactive worlds.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {[
            { id: 'news', label: 'News & Tech', icon: Newspaper },
            { id: 'ai', label: 'AI Market Analyst', icon: Bot },
            { id: 'calendar', label: 'Market Calendar', icon: Calendar },
            { id: 'world', label: 'Market World (3D)', icon: Compass },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionTab(tab.id as typeof sectionTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sectionTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 1: News & Trending Technology */}
      {sectionTab === 'news' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 ${
                  selectedCategory === 'all'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-[#0E1628] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                All Coverage
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 ${
                    selectedCategory === cat.slug
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-[#0E1628] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRefreshNews}
              disabled={loadingNews}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1628] text-slate-700 dark:text-slate-300 hover:border-blue-500"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingNews ? 'animate-spin' : ''}`} />
              Refresh Feeds
            </button>
          </div>

          {loadingNews && articles.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/60 animate-pulse"
                />
              ))}
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No articles available for this category right now.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredArticles.map((article) => (
                <a
                  key={article.id}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 hover:border-blue-500/60 transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {article.categoryLabel} · {article.source}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 shrink-0" />
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {article.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {article.summary}
                    </p>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {new Date(article.publishedAt).toLocaleString()}
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Section 2: AI Market Analysis (Search Grounding + High Thinking) */}
      {sectionTab === 'ai' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                AI Market Intelligence
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Plain-English summaries with web citations and explicit risk disclosures. Never guarantees profits.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
              <button
                type="button"
                onClick={() => setAiMode('grounded')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  aiMode === 'grounded'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Live Search Grounding
              </button>
              <button
                type="button"
                onClick={() => setAiMode('deep')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  aiMode === 'deep'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Deep Macro Thinking
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              'Explain today’s NIFTY 50 & Bank NIFTY movement in simple English',
              'Why is Bitcoin and Ethereum moving today?',
              'How are Gold, Silver, and USD/INR reacting to US Fed expectations?',
              'Top AI and semiconductor startup breakthroughs this week',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setAiQuery(prompt)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-blue-500 transition-colors text-left"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={runAiAnalysis} className="space-y-3">
            <label htmlFor="ai-market-input" className="sr-only">
              Market analysis prompt
            </label>
            <textarea
              id="ai-market-input"
              rows={3}
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder="Ask about any stock, NIFTY 50 sector, crypto trend, gold outlook, or tech innovation..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {aiMode === 'grounded'
                  ? 'Uses Gemini Search Grounding for fresh market headlines and source links.'
                  : 'Uses Gemini Deep Reasoning (High Thinking) for complex multi-factor analysis.'}
              </span>
              <button
                type="submit"
                disabled={aiLoading}
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                {aiLoading ? 'Analyzing Markets...' : 'Run AI Analysis'}
              </button>
            </div>
          </form>

          {aiError && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3 text-sm text-amber-800 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{aiError}</p>
            </div>
          )}

          {aiResult && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {aiResult.mode === 'grounded' ? 'Search Grounded Summary' : 'Deep Thinking Thesis'}
                </span>
                <span className="font-mono">
                  {new Date(aiResult.generatedAt).toLocaleTimeString()}
                </span>
              </div>

              <p className="text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-relaxed">
                {aiResult.summary}
              </p>

              {aiResult.keyTakeaways.length > 0 && (
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                  {aiResult.keyTakeaways.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}

              {aiResult.sources.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Sources Cited
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {aiResult.sources.map((src, i) => (
                      <a
                        key={i}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline border border-slate-200 dark:border-slate-800 rounded-md px-2.5 py-1"
                      >
                        <span className="truncate max-w-[220px]">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-400">
                <strong>Uncertainty & Disclaimer:</strong> {aiResult.uncertaintyNote}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Section 3: Market Calendar */}
      {sectionTab === 'calendar' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Global & Indian Macro Calendar
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upcoming policy decisions, inflation prints, NSE F&O expiries, and earnings windows.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {calendarEvents.map((ev) => (
              <div
                key={ev.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                    <span>{ev.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.time}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.region}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.category}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{ev.note}</p>
                </div>

                <div className="shrink-0">
                  <span
                    className={`text-xs font-semibold ${
                      ev.impact === 'High'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {ev.impact} Impact
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 4: Genie 4 Interactive Market World Explorer */}
      {sectionTab === 'world' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Interactive Financial World Explorer (Genie 4)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time 720p WebRTC interactive walkthroughs of global financial hubs. Use WASD or Arrow keys to explore (120s session cap).
              </p>
            </div>

            {worldStatus === 'live' ? (
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono tabular-nums text-blue-500">
                  {worldSeconds}s / 120s
                </span>
                <button
                  type="button"
                  onClick={stopWorld}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  Stop Session
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startWorld}
                disabled={worldStatus === 'connecting'}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-medium whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {worldStatus === 'connecting' ? 'Connecting WebRTC...' : 'Launch Interactive World'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {WORLD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={worldStatus === 'live'}
                onClick={() => setSelectedPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  selectedPreset.id === preset.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {worldError && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{worldError}</p>
            </div>
          )}

          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className={`w-full h-full object-cover ${worldStatus === 'live' ? 'block' : 'hidden'}`}
            />
            {worldStatus !== 'live' && (
              <>
                <img
                  src="/src/assets/images/world_trading_floor_1796897370696.jpg"
                  alt="Interactive global financial exchange atrium preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-65"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent flex flex-col justify-end p-6">
                  <p className="text-sm font-medium text-white">{selectedPreset.label}</p>
                  <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                    Click Launch Interactive World to stream a live Genie 4 environment over WebRTC. Requires a billing-enabled GEMINI_API_KEY in Settings &gt; Secrets.
                  </p>
                </div>
              </>
            )}
          </div>

          {worldStatus === 'live' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (worldControllerRef.current && customSteer.trim()) {
                  void worldControllerRef.current.steerWorld(customSteer);
                  setCustomSteer('');
                }
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={customSteer}
                onChange={(e) => setCustomSteer(e.target.value)}
                placeholder="Steer environment (e.g. walk toward the live stock ticker board)..."
                className="flex-1 min-w-[220px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500"
              >
                Steer Camera
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
