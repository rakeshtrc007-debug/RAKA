import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Bell, Search, Star } from 'lucide-react';
import type { AssetCategory, AssetChartData, MarketQuote } from '../types/finance';
import {
  formatCompactNumber,
  formatCurrency,
  getMarketStatusLabel,
} from '../utils/financeMath';
import { InteractiveChart } from './InteractiveChart';

interface MarketsViewProps {
  quotes: MarketQuote[];
  trendingCrypto: {
    symbol: string;
    name: string;
    rank: number;
    priceUsd: number | null;
    change24h: number | null;
  }[];
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  chartData: AssetChartData | null;
  loadingChart: boolean;
  chartRange: '1D' | '1W' | '1M' | '1Y';
  onChartRangeChange: (r: '1D' | '1W' | '1M' | '1Y') => void;
  onRetryChart: () => void;
  watchlistSymbols: Set<string>;
  onToggleWatchlist: (symbol: string) => void;
  onOpenAlertModal: (quote: MarketQuote) => void;
}

type FilterTab =
  | 'all'
  | 'indian'
  | 'global'
  | 'crypto'
  | 'commodities'
  | 'forex';

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All Assets' },
  { id: 'indian', label: 'India (NSE / BSE)' },
  { id: 'global', label: 'Global Markets' },
  { id: 'crypto', label: 'Cryptocurrency' },
  { id: 'commodities', label: 'Gold & Silver' },
  { id: 'forex', label: 'Forex' },
];

export const MarketsView: React.FC<MarketsViewProps> = ({
  quotes,
  trendingCrypto,
  selectedSymbol,
  onSelectSymbol,
  chartData,
  loadingChart,
  chartRange,
  onChartRangeChange,
  onRetryChart,
  watchlistSymbols,
  onToggleWatchlist,
  onOpenAlertModal,
}) => {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState<MarketQuote[] | null>(null);
  const [searching, setSearching] = useState(false);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setRemoteResults(null);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/markets/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = (await res.json()) as { results: MarketQuote[] };
        setRemoteResults(data.results);
      }
    } finally {
      setSearching(false);
    }
  };

  const filteredQuotes = useMemo(() => {
    const base = remoteResults ?? quotes;
    const categoryFilter = (cat: AssetCategory) => {
      if (activeTab === 'all') return true;
      if (activeTab === 'indian') return cat === 'index_in' || cat === 'stock_in';
      if (activeTab === 'global') return cat === 'index_global' || cat === 'stock_global';
      if (activeTab === 'crypto') return cat === 'crypto';
      if (activeTab === 'commodities') return cat === 'commodity';
      if (activeTab === 'forex') return cat === 'forex';
      return true;
    };

    const q = searchQuery.trim().toLowerCase();
    return base.filter((item) => {
      if (!categoryFilter(item.category)) return false;
      if (!q || remoteResults) return true;
      return (
        item.symbol.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q)
      );
    });
  }, [quotes, remoteResults, activeTab, searchQuery]);

  const activeQuote =
    filteredQuotes.find((q) => q.symbol === selectedSymbol) ??
    quotes.find((q) => q.symbol === selectedSymbol) ??
    filteredQuotes[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Global Markets & Screener
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            NSE/BSE equities, US & global stocks, crypto market caps, precious metals, and FX.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search stocks and cryptocurrencies"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value.trim()) setRemoteResults(null);
              }}
              placeholder="Search RELIANCE, NVDA, BTC..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1628] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-[#0E1628] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Selected Asset Chart */}
      {activeQuote && (
        <InteractiveChart
          data={chartData}
          loading={loadingChart}
          range={chartRange}
          onRangeChange={onChartRangeChange}
          onRetry={onRetryChart}
          assetTitle={`${activeQuote.name} (${activeQuote.symbol})`}
        />
      )}

      {/* High-Density Market Data Grid */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Asset</th>
                <th className="py-3 px-3">Exchange</th>
                <th className="py-3 px-3 text-right">Price</th>
                <th className="py-3 px-3 text-right">Change</th>
                <th className="py-3 px-3 text-right hidden md:table-cell">Day Range</th>
                <th className="py-3 px-3 text-right hidden lg:table-cell">Vol / Mkt Cap</th>
                <th className="py-3 px-3 hidden sm:table-cell">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {filteredQuotes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No matching tickers found. Try searching an NSE symbol like TATAMOTORS.NS or AAPL.
                  </td>
                </tr>
              ) : (
                filteredQuotes.map((q) => {
                  const isPos = (q.changePercent ?? 0) >= 0;
                  const selected = q.symbol === activeQuote?.symbol;
                  const inWatchlist = watchlistSymbols.has(q.symbol);
                  return (
                    <tr
                      key={q.symbol}
                      className={`transition-colors ${
                        selected
                          ? 'bg-blue-50/70 dark:bg-[#13213C]'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectSymbol(q.symbol)}
                          className="text-left group"
                        >
                          <div className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                            {q.shortName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                            {q.name}
                          </div>
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {q.exchange}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {q.symbol === 'USD/INR' && q.price !== null
                          ? `₹${q.price.toFixed(4)}`
                          : formatCurrency(q.price, q.currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {q.changePercent !== null ? (
                          <span
                            className={`inline-flex items-center justify-end gap-0.5 text-xs font-semibold ${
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
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 hidden md:table-cell whitespace-nowrap">
                        {q.dayLow !== null && q.dayHigh !== null
                          ? `${formatCurrency(q.dayLow, q.currency)} – ${formatCurrency(q.dayHigh, q.currency)}`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 hidden lg:table-cell whitespace-nowrap">
                        {q.marketCap
                          ? formatCompactNumber(q.marketCap, q.currency)
                          : q.volume && q.volume > 0
                            ? formatCompactNumber(q.volume)
                            : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400 hidden sm:table-cell whitespace-nowrap">
                        {getMarketStatusLabel(q.marketStatus)} · {q.source}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleWatchlist(q.symbol)}
                            aria-label={`${inWatchlist ? 'Remove' : 'Add'} ${q.shortName} watchlist`}
                            className={`p-2 rounded-lg transition-colors ${
                              inWatchlist
                                ? 'text-blue-600 dark:text-blue-400 bg-blue-500/10'
                                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                          >
                            <Star className={`w-4 h-4 ${inWatchlist ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenAlertModal(q)}
                            aria-label={`Set alert for ${q.shortName}`}
                            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                          >
                            <Bell className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trending Cryptocurrencies */}
      {trendingCrypto.length > 0 && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Trending Cryptocurrencies
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Source · CoinGecko Trending
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {trendingCrypto.map((coin) => {
              const pos = (coin.change24h ?? 0) >= 0;
              return (
                <div
                  key={coin.symbol}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {coin.name} ({coin.symbol})
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Market Cap Rank #{coin.rank}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {coin.priceUsd !== null ? formatCurrency(coin.priceUsd, 'USD') : '—'}
                    </div>
                    {coin.change24h !== null && (
                      <div
                        className={`text-xs ${
                          pos
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {pos ? '+' : ''}
                        {coin.change24h.toFixed(2)}%
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
