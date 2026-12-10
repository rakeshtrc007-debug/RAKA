import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { AlertCondition, MarketQuote } from '../types/finance';
import { formatCurrency } from '../utils/financeMath';

interface LegalModalProps {
  doc: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ doc, onClose }) => {
  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1628] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
          <h2 id="legal-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
            {doc === 'privacy' ? 'RAKA Trending — Privacy Policy' : 'RAKA Trending — Terms of Service'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal document"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {doc === 'privacy' ? (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>1. Data We Collect:</strong> When you create a RAKA Trending account, we store your name, email address, securely hashed password (scrypt), notification preferences, personalized watchlist, price alerts, and private portfolio holdings.
            </p>
            <p>
              <strong>2. Portfolio Privacy:</strong> Your portfolio holdings, purchase prices, and profit/loss metrics are strictly private to your authenticated account and are never shared publicly or sold to third parties.
            </p>
            <p>
              <strong>3. API Keys & Backend Security:</strong> Market data requests and Gemini AI queries are executed on the server. Session tokens are kept in application memory and never exposed in browser localStorage.
            </p>
            <p>
              <strong>4. Your Rights:</strong> You can export, update, or remove your portfolio entries, watchlists, and alerts at any time directly inside the application.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>1. Informational Purpose Only:</strong> RAKA Trending provides market quotes, charts, news summaries, and AI-generated research solely for educational and informational purposes. Nothing on this platform constitutes financial, investment, tax, or legal advice.
            </p>
            <p>
              <strong>2. Market Data Delays & Accuracy:</strong> Equity indices, NSE/BSE stocks, global equities, and commodity futures sourced from free-tier public APIs may be delayed (typically ~15 minutes) or temporarily unavailable. Always verify live execution prices with your licensed broker before trading.
            </p>
            <p>
              <strong>3. No Guaranteed Returns:</strong> Financial markets carry inherent risk of loss. AI market analysis explicitly highlights uncertainty and never promises guaranteed profits.
            </p>
            <p>
              <strong>4. Acceptable Use:</strong> Automated scraping, unauthorized admin access attempts, or abuse of backend endpoints is prohibited.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

interface QuickAlertModalProps {
  quote: MarketQuote | null;
  onClose: () => void;
  onCreateAlert: (payload: {
    symbol: string;
    name: string;
    condition: AlertCondition;
    targetValue: number;
    currency: 'INR' | 'USD';
  }) => Promise<void>;
}

export const QuickAlertModal: React.FC<QuickAlertModalProps> = ({
  quote,
  onClose,
  onCreateAlert,
}) => {
  const [condition, setCondition] = useState<AlertCondition>('price_above');
  const [target, setTarget] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!quote) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = Number(target);
    if (!target.trim() || Number.isNaN(num) || num <= 0) {
      setError('Enter a positive target value.');
      return;
    }
    setSaving(true);
    try {
      await onCreateAlert({
        symbol: quote.symbol,
        name: quote.shortName,
        condition,
        targetValue: num,
        currency: quote.currency,
      });
      setTarget('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save alert.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-alert-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1628] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="quick-alert-title" className="text-base font-bold text-slate-900 dark:text-white">
              Set Price Alert · {quote.shortName}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Latest: {formatCurrency(quote.price, quote.currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close price alert modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="qa-cond" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Trigger Condition
            </label>
            <select
              id="qa-cond"
              value={condition}
              onChange={(e) => setCondition(e.target.value as AlertCondition)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              <option value="price_above">Price Above (&gt;=)</option>
              <option value="price_below">Price Below (&lt;=)</option>
              <option value="pct_change_up">% Gain (&gt;=)</option>
              <option value="pct_change_down">% Drop (&gt;=)</option>
            </select>
          </div>

          <div>
            <label htmlFor="qa-val" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Target {condition.startsWith('pct') ? '(%)' : `(${quote.currency})`}
            </label>
            <input
              id="qa-val"
              type="number"
              step="any"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder={quote.price ? String(Math.round(quote.price * 1.02)) : '100'}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono"
            />
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white"
            >
              {saving ? 'Saving...' : 'Save Alert'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
