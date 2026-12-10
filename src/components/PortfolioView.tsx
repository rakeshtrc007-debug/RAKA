import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import type { MarketQuote, PortfolioHolding } from '../types/finance';
import {
  computePortfolioSummary,
  formatCurrency,
} from '../utils/financeMath';

interface PortfolioViewProps {
  quotes: MarketQuote[];
  holdings: PortfolioHolding[];
  isAuthenticated: boolean;
  onAddHolding: (payload: {
    symbol: string;
    name: string;
    category: MarketQuote['category'];
    currency: 'INR' | 'USD';
    quantity: number;
    buyPrice: number;
    notes?: string;
  }) => Promise<void>;
  onRemoveHolding: (id: string) => void;
  onNavigateProfile: () => void;
}

const ALLOCATION_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#6366F1', '#EC4899', '#14B8A6'];

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  quotes,
  holdings,
  isAuthenticated,
  onAddHolding,
  onRemoveHolding,
  onNavigateProfile,
}) => {
  const [symbol, setSymbol] = useState(quotes.find((q) => q.symbol === 'RELIANCE.NS')?.symbol || quotes[0]?.symbol || 'BTC');
  const [quantity, setQuantity] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const quotesBySymbol = useMemo(
    () => Object.fromEntries(quotes.map((q) => [q.symbol, q])),
    [quotes],
  );
  const usdInrRate = quotesBySymbol['USD/INR']?.price ?? 85;

  const summary = useMemo(
    () => computePortfolioSummary(holdings, quotesBySymbol, usdInrRate),
    [holdings, quotesBySymbol, usdInrRate],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const qtyNum = Number(quantity);
    const priceNum = Number(buyPrice);

    if (!quantity.trim() || Number.isNaN(qtyNum) || qtyNum <= 0) {
      setFormError('Quantity must be greater than zero.');
      return;
    }
    if (!buyPrice.trim() || Number.isNaN(priceNum) || priceNum <= 0) {
      setFormError('Purchase price must be greater than zero.');
      return;
    }
    const q = quotesBySymbol[symbol];
    if (!q) {
      setFormError('Select a valid asset from the list.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddHolding({
        symbol: q.symbol,
        name: q.name,
        category: q.category,
        currency: q.currency,
        quantity: qtyNum,
        buyPrice: priceNum,
        notes: notes.trim() || undefined,
      });
      setQuantity('');
      setBuyPrice('');
      setNotes('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add holding.');
    } finally {
      setSubmitting(false);
    }
  };

  const pnlPositive = summary.totalPnlInr >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Portfolio Tracker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track stocks, ETFs, and crypto holdings with real-time P&L valuation and allocation breakdown.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Lock className="w-3.5 h-3.5 text-blue-500" />
          <span>
            {isAuthenticated
              ? 'Private account storage (protected)'
              : 'Local preview mode — sign in to save privately on server'}
          </span>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={onNavigateProfile}
              className="ml-2 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-500"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Portfolio Value (INR)</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(summary.totalCurrentInr, 'INR')}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
            FX Basis: ₹{usdInrRate.toFixed(2)} / USD
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Invested Capital</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(summary.totalInvestedInr, 'INR')}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {holdings.length} active positions
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Unrealized Profit / Loss</div>
          <div
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums flex items-center gap-1.5 ${
              pnlPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {pnlPositive ? (
              <ArrowUpRight className="w-5 h-5" />
            ) : (
              <ArrowDownRight className="w-5 h-5" />
            )}
            {pnlPositive ? '+' : ''}
            {formatCurrency(summary.totalPnlInr, 'INR')}
          </div>
          <div
            className={`mt-1 text-xs font-mono tabular-nums ${
              pnlPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {pnlPositive ? '+' : ''}
            {summary.totalPnlPercent.toFixed(2)}% overall return
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Holding Form */}
        <section className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Add Holding
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="holding-asset" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Stock or Crypto
              </label>
              <select
                id="holding-asset"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                {quotes
                  .filter((q) => q.category !== 'forex')
                  .map((q) => (
                    <option key={q.symbol} value={q.symbol}>
                      {q.shortName} — {q.name} ({q.currency})
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="holding-qty" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Quantity
                </label>
                <input
                  id="holding-qty"
                  type="number"
                  step="any"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="10"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label htmlFor="holding-price" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Buy Price ({quotesBySymbol[symbol]?.currency || 'INR'})
                </label>
                <input
                  id="holding-price"
                  type="number"
                  step="any"
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value)}
                  placeholder="2450"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="holding-notes" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Notes (Optional)
              </label>
              <input
                id="holding-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Long-term core position"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>

            {formError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Adding Holding...' : 'Add to Portfolio'}
            </button>
          </form>
        </section>

        {/* Holdings Table & Allocation Bar */}
        <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Holdings & Allocation
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {holdings.length} positions
            </span>
          </div>

          {summary.valuations.length > 0 && (
            <div className="space-y-2.5">
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-900">
                {summary.valuations.map((row, idx) => (
                  <div
                    key={row.holding.id}
                    style={{
                      width: `${Math.max(2, row.allocationPercent)}%`,
                      backgroundColor: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
                    }}
                    title={`${row.holding.symbol}: ${row.allocationPercent.toFixed(1)}%`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 font-mono">
                {summary.valuations.map((row, idx) => (
                  <span key={row.holding.id} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm inline-block"
                      style={{
                        backgroundColor: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
                      }}
                    />
                    {row.holding.symbol} {row.allocationPercent.toFixed(1)}%
                  </span>
                ))}
              </div>
            </div>
          )}

          {summary.valuations.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No holdings added yet.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add your first stock, gold, or crypto position on the left to compute live P&amp;L and portfolio charts.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3">Asset</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Avg Buy</th>
                    <th className="py-2.5 px-3 text-right">Current</th>
                    <th className="py-2.5 px-3 text-right">Value</th>
                    <th className="py-2.5 px-3 text-right">P&amp;L</th>
                    <th className="py-2.5 pl-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm font-mono tabular-nums">
                  {summary.valuations.map((row) => {
                    const isPos = (row.pnl ?? 0) >= 0;
                    return (
                      <tr key={row.holding.id}>
                        <td className="py-3 pr-3 font-sans">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {row.holding.symbol}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {row.holding.name}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right text-slate-700 dark:text-slate-300">
                          {row.holding.quantity}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-400">
                          {formatCurrency(row.holding.buyPrice, row.holding.currency)}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-900 dark:text-white">
                          {formatCurrency(row.currentPrice, row.holding.currency)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-slate-900 dark:text-white">
                          {formatCurrency(
                            row.currentValue ?? row.investedValue,
                            row.holding.currency,
                          )}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-semibold ${
                            row.pnl === null
                              ? 'text-slate-400'
                              : isPos
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {row.pnl === null
                            ? '—'
                            : `${isPos ? '+' : ''}${formatCurrency(row.pnl, row.holding.currency)} (${row.pnlPercent?.toFixed(1)}%)`}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => onRemoveHolding(row.holding.id)}
                            aria-label={`Remove ${row.holding.symbol} holding`}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
