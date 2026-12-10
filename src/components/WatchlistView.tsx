import React, { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BellOff,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import type {
  AlertCondition,
  MarketQuote,
  PriceAlert,
  WatchlistEntry,
} from '../types/finance';
import { evaluateAlertTrigger, formatCurrency } from '../utils/financeMath';

interface WatchlistViewProps {
  quotes: MarketQuote[];
  watchlist: WatchlistEntry[];
  alerts: PriceAlert[];
  isAuthenticated: boolean;
  onToggleWatchlist: (symbol: string) => void;
  onSelectSymbol: (symbol: string) => void;
  onCreateAlert: (payload: {
    symbol: string;
    name: string;
    condition: AlertCondition;
    targetValue: number;
    currency: 'INR' | 'USD';
  }) => Promise<void>;
  onToggleAlert: (id: string) => void;
  onDeleteAlert: (id: string) => void;
  onNavigateProfile: () => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  quotes,
  watchlist,
  alerts,
  isAuthenticated,
  onToggleWatchlist,
  onSelectSymbol,
  onCreateAlert,
  onToggleAlert,
  onDeleteAlert,
  onNavigateProfile,
}) => {
  const [alertSymbol, setAlertSymbol] = useState(quotes[0]?.symbol || '^NSEI');
  const [alertCondition, setAlertCondition] = useState<AlertCondition>('price_above');
  const [alertTarget, setAlertTarget] = useState('');
  const [alertError, setAlertError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const quotesBySymbol = Object.fromEntries(quotes.map((q) => [q.symbol, q]));

  const watchedQuotes = watchlist
    .map((w) => quotesBySymbol[w.symbol])
    .filter((q): q is MarketQuote => Boolean(q));

  const handleAddAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError(null);
    const num = Number(alertTarget);
    if (!alertTarget.trim() || Number.isNaN(num) || num <= 0) {
      setAlertError('Enter a positive numeric target threshold.');
      return;
    }
    const q = quotesBySymbol[alertSymbol];
    if (!q) {
      setAlertError('Select a valid market symbol.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateAlert({
        symbol: q.symbol,
        name: q.shortName,
        condition: alertCondition,
        targetValue: num,
        currency: q.currency,
      });
      setAlertTarget('');
    } catch (err) {
      setAlertError(err instanceof Error ? err.message : 'Unable to save alert.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Watchlist & Price Alerts
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Monitor personalized tickers and configure custom price or percentage change alerts.
          </p>
        </div>

        {!isAuthenticated && (
          <button
            type="button"
            onClick={onNavigateProfile}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors self-start"
          >
            Sign In to Sync Privately
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Watchlist Cards */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Saved Assets ({watchedQuotes.length})
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isAuthenticated ? 'Synced to Private Account' : 'Guest Session Storage'}
            </span>
          </div>

          {watchedQuotes.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl space-y-2">
              <Star className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Your watchlist is empty.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Star any stock, index, or crypto from Home or Markets to track it here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {watchedQuotes.map((q) => {
                const pos = (q.changePercent ?? 0) >= 0;
                return (
                  <div
                    key={q.symbol}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSymbol(q.symbol)}
                      className="text-left min-w-0 flex-1 group"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                        {q.shortName} · {q.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {q.exchange} · {q.delayLabel}
                      </div>
                    </button>

                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {q.symbol === 'USD/INR' && q.price !== null
                          ? `₹${q.price.toFixed(4)}`
                          : formatCurrency(q.price, q.currency)}
                      </div>
                      {q.changePercent !== null && (
                        <div
                          className={`inline-flex items-center gap-0.5 text-xs ${
                            pos
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {pos ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                          {pos ? '+' : ''}
                          {q.changePercent.toFixed(2)}%
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleWatchlist(q.symbol)}
                      aria-label={`Remove ${q.shortName} from watchlist`}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Price Alerts Panel */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Custom Price & % Alerts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evaluated against incoming market updates.
            </p>
          </div>

          <form onSubmit={handleAddAlert} className="space-y-3">
            <div>
              <label htmlFor="alert-symbol" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Asset
              </label>
              <select
                id="alert-symbol"
                value={alertSymbol}
                onChange={(e) => setAlertSymbol(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                {quotes.map((q) => (
                  <option key={q.symbol} value={q.symbol}>
                    {q.shortName} ({q.symbol}) — {formatCurrency(q.price, q.currency)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="alert-cond" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Condition
                </label>
                <select
                  id="alert-cond"
                  value={alertCondition}
                  onChange={(e) => setAlertCondition(e.target.value as AlertCondition)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="price_above">Price Above (&gt;=)</option>
                  <option value="price_below">Price Below (&lt;=)</option>
                  <option value="pct_change_up">% Gain (&gt;=)</option>
                  <option value="pct_change_down">% Drop (&gt;=)</option>
                </select>
              </div>

              <div>
                <label htmlFor="alert-target" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Target {alertCondition.startsWith('pct') ? '(%)' : '(Price)'}
                </label>
                <input
                  id="alert-target"
                  type="number"
                  step="any"
                  value={alertTarget}
                  onChange={(e) => setAlertTarget(e.target.value)}
                  placeholder={alertCondition.startsWith('pct') ? '3.5' : '25000'}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            {alertError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{alertError}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Saving Alert...' : 'Create Alert'}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Configured Alerts ({alerts.length})
            </h3>
            {alerts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                No alerts set yet. Create one above to get notified on price moves.
              </p>
            ) : (
              <div className="space-y-2">
                {alerts.map((al) => {
                  const isTriggered = evaluateAlertTrigger(al, quotesBySymbol[al.symbol]);
                  const condLabel =
                    al.condition === 'price_above'
                      ? `Price >= ${formatCurrency(al.targetValue, al.currency)}`
                      : al.condition === 'price_below'
                        ? `Price <= ${formatCurrency(al.targetValue, al.currency)}`
                        : al.condition === 'pct_change_up'
                          ? `Gain >= +${al.targetValue}%`
                          : `Drop >= -${Math.abs(al.targetValue)}%`;

                  return (
                    <div
                      key={al.id}
                      className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${
                        isTriggered
                          ? 'border-emerald-500/60 bg-emerald-500/10'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">
                          {al.name} · {condLabel}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isTriggered
                            ? 'Triggered on latest quote'
                            : al.active
                              ? 'Monitoring active'
                              : 'Paused'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleAlert(al.id)}
                          aria-label={`${al.active ? 'Pause' : 'Resume'} alert for ${al.name}`}
                          className="p-2 rounded-lg text-slate-500 hover:text-blue-500"
                        >
                          {al.active ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAlert(al.id)}
                          aria-label={`Delete alert for ${al.name}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
