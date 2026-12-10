import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Bot,
  ChevronRight,
  Globe,
  RefreshCw,
  Star,
} from 'lucide-react';
import type {
  AssetChartData,
  FeaturedTrend,
  MarketQuote,
  NewsArticle,
} from '../types/finance';
import {
  formatCompactNumber,
  formatCurrency,
  getMarketStatusLabel,
} from '../utils/financeMath';
import { InteractiveChart } from './InteractiveChart';

interface HomeViewProps {
  quotes: MarketQuote[];
  loadingQuotes: boolean;
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  chartData: AssetChartData | null;
  loadingChart: boolean;
  chartRange: '1D' | '1W' | '1M' | '1Y';
  onChartRangeChange: (r: '1D' | '1W' | '1M' | '1Y') => void;
  onRetryChart: () => void;
  onRefreshQuotes: () => void;
  watchlistSymbols: Set<string>;
  onToggleWatchlist: (symbol: string) => void;
  onOpenAlertModal: (quote: MarketQuote) => void;
  featuredTrends: FeaturedTrend[];
  techNews: NewsArticle[];
  onNavigateTab: (tab: 'home' | 'markets' | 'news' | 'watchlist' | 'portfolio' | 'profile') => void;
  onOpenAiPanel: () => void;
}

const BENCHMARK_SYMBOLS = [
  '^NSEI',
  '^BSESN',
  '^NSEBANK',
  '^IXIC',
  '^GSPC',
  '^DJI',
  'BTC',
  'ETH',
  'GC=F',
  'SI=F',
  'USD/INR',
];

export const HomeView: React.FC<HomeViewProps> = ({
  quotes,
  loadingQuotes,
  selectedSymbol,
  onSelectSymbol,
  chartData,
  loadingChart,
  chartRange,
  onChartRangeChange,
  onRetryChart,
  onRefreshQuotes,
  watchlistSymbols,
  onToggleWatchlist,
  onOpenAlertModal,
  featuredTrends,
  techNews,
  onNavigateTab,
  onOpenAiPanel,
}) => {
  const benchmarks = BENCHMARK_SYMBOLS.map(
    (sym) => quotes.find((q) => q.symbol === sym),
  ).filter((q): q is MarketQuote => Boolean(q));

  const selectedQuote =
    quotes.find((q) => q.symbol === selectedSymbol) ?? benchmarks[0] ?? quotes[0];

  const usdInrQuote = quotes.find((q) => q.symbol === 'USD/INR');
  const usdInrRate = usdInrQuote?.price ?? 85;
  const goldQuote = quotes.find((q) => q.symbol === 'GC=F');
  const silverQuote = quotes.find((q) => q.symbol === 'SI=F');

  // Top Gainers, Losers & Most Active from stocks + crypto
  const tradable = quotes.filter(
    (q) =>
      (q.category === 'stock_in' || q.category === 'stock_global' || q.category === 'crypto') &&
      q.price !== null &&
      q.changePercent !== null,
  );
  const topGainers = [...tradable]
    .sort((a, b) => (b.changePercent ?? 0) - (a.changePercent ?? 0))
    .slice(0, 4);
  const topLosers = [...tradable]
    .sort((a, b) => (a.changePercent ?? 0) - (b.changePercent ?? 0))
    .slice(0, 4);
  const mostActive = [...tradable]
    .sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0))
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Hero Market Spotlight */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white">
        <img
          src="/src/assets/images/hero_financial_terminal_1796897371723.jpg"
          alt="Global financial skyline at dusk"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#060B16]/95 via-[#081226]/85 to-[#060B16]/55"
          aria-hidden="true"
        />
        <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs font-medium text-blue-300 tracking-wide">
              Global Markets · Indian NSE/BSE · Crypto · Precious Metals
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              Worldwide Market Intelligence & Trending Financial Pulse
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Track Indian and global indices, live cryptocurrencies, gold and silver bullion,
              private portfolios, and search-grounded AI market summaries in one unified terminal.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenAiPanel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Bot className="w-4 h-4" />
                Ask AI Market Analyst
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('markets')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium border border-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                <Globe className="w-4 h-4" />
                Explore All Markets
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-start lg:items-end justify-end gap-2">
            <button
              type="button"
              onClick={onRefreshQuotes}
              disabled={loadingQuotes}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-900 border border-slate-700/80 text-xs font-medium text-slate-200 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingQuotes ? 'animate-spin' : ''}`} />
              {loadingQuotes ? 'Refreshing Feeds...' : 'Refresh Market Quotes'}
            </button>
            <p className="text-xs text-slate-400">
              Equities & futures carry exchange delays (~15m) where noted.
            </p>
          </div>
        </div>
      </section>

      {/* 11 Required Global & Indian Benchmarks */}
      <section aria-labelledby="benchmarks-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="benchmarks-heading" className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
              Global & Indian Benchmarks
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select any benchmark card to load its interactive price chart and details.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            11 Core Indicators
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {benchmarks.map((q) => {
            const isSelected = selectedQuote?.symbol === q.symbol;
            const isPos = (q.changePercent ?? 0) >= 0;
            const hasPrice = q.price !== null;
            return (
              <button
                key={q.symbol}
                type="button"
                onClick={() => onSelectSymbol(q.symbol)}
                className={`text-left rounded-xl p-4 border transition-all duration-150 ${
                  isSelected
                    ? 'bg-blue-50/70 dark:bg-[#12203B] border-blue-500/80 ring-1 ring-blue-500/40'
                    : 'bg-white dark:bg-[#0E1628] border-slate-200 dark:border-slate-800/90 hover:border-blue-400/60 dark:hover:border-blue-500/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {q.shortName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {q.exchange} · {getMarketStatusLabel(q.marketStatus)}
                    </div>
                  </div>
                  {hasPrice && q.changePercent !== null ? (
                    <span
                      className={`inline-flex items-center gap-0.5 text-xs font-mono font-semibold tabular-nums shrink-0 ${
                        isPos
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isPos ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      {isPos ? '+' : ''}
                      {q.changePercent.toFixed(2)}%
                    </span>
                  ) : (
                    <span className="text-xs text-amber-600 dark:text-amber-400">
                      Unavailable
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {q.symbol === 'USD/INR' && q.price !== null
                      ? `₹${q.price.toFixed(4)}`
                      : formatCurrency(q.price, q.currency)}
                  </span>
                  {q.change !== null && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isPos
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isPos ? '+' : ''}
                      {q.change.toFixed(2)}
                    </span>
                  )}
                </div>

                <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="truncate">{q.delayLabel}</span>
                  <span className="font-mono tabular-nums shrink-0 ml-2">
                    {q.timestamp
                      ? new Date(q.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Asset Interactive Chart + Asset Inspector */}
      {selectedQuote && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8">
            <InteractiveChart
              data={chartData}
              loading={loadingChart}
              range={chartRange}
              onRangeChange={onChartRangeChange}
              onRetry={onRetryChart}
              assetTitle={`${selectedQuote.name} (${selectedQuote.symbol})`}
            />
          </div>

          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedQuote.exchange} · {selectedQuote.source}
                  </p>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
                    {selectedQuote.name}
                  </h3>
                </div>
                <span className="text-xs font-mono text-blue-600 dark:text-blue-400">
                  {selectedQuote.symbol}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Day High</span>
                  <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(selectedQuote.dayHigh, selectedQuote.currency)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Day Low</span>
                  <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(selectedQuote.dayLow, selectedQuote.currency)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Previous Close</span>
                  <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(selectedQuote.previousClose, selectedQuote.currency)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Volume / Cap</span>
                  <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {selectedQuote.marketCap
                      ? formatCompactNumber(selectedQuote.marketCap, selectedQuote.currency)
                      : selectedQuote.volume && selectedQuote.volume > 0
                        ? formatCompactNumber(selectedQuote.volume)
                        : '—'}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => onToggleWatchlist(selectedQuote.symbol)}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                  watchlistSymbols.has(selectedQuote.symbol)
                    ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-500'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                }`}
              >
                <Star
                  className={`w-4 h-4 ${
                    watchlistSymbols.has(selectedQuote.symbol) ? 'fill-current' : ''
                  }`}
                />
                {watchlistSymbols.has(selectedQuote.symbol)
                  ? 'Saved in Watchlist'
                  : 'Add to Watchlist'}
              </button>

              <button
                type="button"
                onClick={() => onOpenAlertModal(selectedQuote)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                <Bell className="w-4 h-4" />
                Set Price Alert
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Gold & Silver Bullion Spotlight + Top Movers */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Precious Metals Desk */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] overflow-hidden flex flex-col">
          <div className="relative h-40">
            <img
              src="/src/assets/images/commodity_gold_bullion_1796897372409.jpg"
              alt="Fine gold and silver bullion bars"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E1628] via-[#0E1628]/40 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
              <div>
                <p className="text-xs text-amber-300 font-medium">Precious Metals Desk</p>
                <h3 className="text-base font-semibold text-white">Gold & Silver Rates</h3>
              </div>
              <span className="text-xs font-mono text-slate-200">
                FX ₹{usdInrRate.toFixed(2)}/$
              </span>
            </div>
          </div>

          <div className="p-4 space-y-3 flex-1">
            {[
              {
                quote: goldQuote,
                title: 'Gold (COMEX Futures)',
                inrLabel:
                  goldQuote?.price !== null && goldQuote?.price !== undefined
                    ? `≈ ₹${Math.round((goldQuote.price / 31.1035) * 10 * usdInrRate).toLocaleString('en-IN')} / 10g`
                    : '—',
              },
              {
                quote: silverQuote,
                title: 'Silver (COMEX Futures)',
                inrLabel:
                  silverQuote?.price !== null && silverQuote?.price !== undefined
                    ? `≈ ₹${Math.round((silverQuote.price / 31.1035) * 1000 * usdInrRate).toLocaleString('en-IN')} / 1kg`
                    : '—',
              },
            ].map((item) => {
              const q = item.quote;
              const isPos = (q?.changePercent ?? 0) >= 0;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => q && onSelectSymbol(q.symbol)}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500/60 transition-colors flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {item.inrLabel}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(q?.price, 'USD')}
                    </div>
                    {q?.changePercent !== null && q?.changePercent !== undefined && (
                      <div
                        className={`text-xs font-mono tabular-nums ${
                          isPos
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isPos ? '+' : ''}
                        {q.changePercent.toFixed(2)}%
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Top Gainers / Losers / Most Active */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Market Movers (NSE, Global & Crypto)
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('markets')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              View full screener
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { title: 'Top Gainers', list: topGainers },
              { title: 'Top Losers', list: topLosers },
              { title: 'Most Active', list: mostActive },
            ].map((col) => (
              <div key={col.title} className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {col.title}
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {col.list.length === 0 ? (
                    <p className="py-4 text-xs text-slate-500">Quotes loading...</p>
                  ) : (
                    col.list.map((q) => {
                      const pos = (q.changePercent ?? 0) >= 0;
                      return (
                        <button
                          key={q.symbol}
                          type="button"
                          onClick={() => onSelectSymbol(q.symbol)}
                          className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-900/60 px-1.5 rounded transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {q.shortName}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {q.exchange}
                            </div>
                          </div>
                          <div className="text-right font-mono tabular-nums shrink-0">
                            <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                              {formatCurrency(q.price, q.currency)}
                            </div>
                            <div
                              className={`text-[11px] ${
                                pos
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {pos ? '+' : ''}
                              {(q.changePercent ?? 0).toFixed(2)}%
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Trends & Trending Technology Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] overflow-hidden flex flex-col">
          <div className="relative h-40">
            <img
              src="/src/assets/images/trend_ai_datacenter_1796897371736.jpg"
              alt="AI semiconductor wafer and server rack infrastructure"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E1628] via-[#0E1628]/40 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
              <div>
                <p className="text-xs text-blue-300 font-medium">Trending Technology</p>
                <h3 className="text-base font-semibold text-white">AI, Startups & Silicon</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('news')}
                className="text-xs font-medium text-blue-300 hover:text-white"
              >
                Read All
              </button>
            </div>
          </div>

          <div className="p-4 divide-y divide-slate-100 dark:divide-slate-800/80">
            {techNews.slice(0, 3).map((article) => (
              <a
                key={article.id}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block py-2.5 first:pt-0 last:pb-0 group"
              >
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                  {article.title}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {article.source} · {new Date(article.publishedAt).toLocaleDateString()}
                </div>
              </a>
            ))}
            {techNews.length === 0 && (
              <p className="text-xs text-slate-500 py-3">
                Tech headlines will appear here once feed sync completes.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Featured Market Themes
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Curated Market Themes
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {featuredTrends.map((trend) => (
              <button
                key={trend.id}
                type="button"
                onClick={() => onSelectSymbol(trend.symbol)}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500/60 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    {trend.topic}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {trend.title}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {trend.summary}
                  </p>
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Track {trend.symbol}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
