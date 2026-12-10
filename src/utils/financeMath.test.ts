import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePortfolioSummary,
  evaluateAlertTrigger,
  formatCompactNumber,
  formatCurrency,
} from './financeMath';
import type { MarketQuote, PortfolioHolding, PriceAlert } from '../types/finance';

const baseQuote = (overrides: Partial<MarketQuote>): MarketQuote => ({
  symbol: 'TEST',
  name: 'Test Asset',
  shortName: 'TEST',
  category: 'stock_in',
  exchange: 'NSE',
  currency: 'INR',
  price: 1000,
  previousClose: 950,
  change: 50,
  changePercent: 5.26,
  dayHigh: 1010,
  dayLow: 940,
  volume: 100000,
  marketCap: 500000000,
  marketStatus: 'open',
  delayLabel: 'Delayed ~15m',
  source: 'Test',
  timestamp: '2026-12-10T09:00:00Z',
  ...overrides,
});

test('computePortfolioSummary calculates INR & USD holdings accurately', () => {
  const holdings: PortfolioHolding[] = [
    {
      id: 'h1',
      symbol: 'RELIANCE.NS',
      name: 'Reliance Industries',
      category: 'stock_in',
      currency: 'INR',
      quantity: 10,
      buyPrice: 2500,
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'h2',
      symbol: 'BTC',
      name: 'Bitcoin',
      category: 'crypto',
      currency: 'USD',
      quantity: 0.1,
      buyPrice: 80000,
      createdAt: '2026-12-01T00:00:00Z',
    },
  ];

  const quotes: Record<string, MarketQuote> = {
    'RELIANCE.NS': baseQuote({ symbol: 'RELIANCE.NS', price: 2700, currency: 'INR' }),
    BTC: baseQuote({ symbol: 'BTC', price: 90000, currency: 'USD' }),
  };

  const summary = computePortfolioSummary(holdings, quotes, 85);

  // h1: invested 25,000 INR, current 27,000 INR, PnL +2,000 INR
  // h2: invested 8,000 USD (680,000 INR), current 9,000 USD (765,000 INR), PnL +85,000 INR
  assert.equal(summary.totalInvestedInr, 705000);
  assert.equal(summary.totalCurrentInr, 792000);
  assert.equal(summary.totalPnlInr, 87000);
  assert.equal(summary.pricedCount, 2);
  assert.equal(summary.unpricedCount, 0);
  assert.ok(Math.abs(summary.valuations[0].allocationPercent + summary.valuations[1].allocationPercent - 100) < 0.001);
});

test('computePortfolioSummary handles unavailable prices without faking PnL', () => {
  const holdings: PortfolioHolding[] = [
    {
      id: 'h1',
      symbol: 'UNKNOWN.NS',
      name: 'Unknown Stock',
      category: 'stock_in',
      currency: 'INR',
      quantity: 5,
      buyPrice: 100,
      createdAt: '2026-12-01T00:00:00Z',
    },
  ];
  const summary = computePortfolioSummary(holdings, {}, 85);
  assert.equal(summary.totalInvestedInr, 500);
  assert.equal(summary.totalPnlInr, 0);
  assert.equal(summary.unpricedCount, 1);
  assert.equal(summary.valuations[0].pnl, null);
});

test('evaluateAlertTrigger handles price and percentage thresholds', () => {
  const quote = baseQuote({ symbol: 'BTC', price: 95000, changePercent: -4.2, currency: 'USD' });

  const aboveAlert: PriceAlert = {
    id: 'a1',
    symbol: 'BTC',
    name: 'Bitcoin',
    condition: 'price_above',
    targetValue: 94000,
    currency: 'USD',
    active: true,
    triggered: false,
    createdAt: '2026-12-01T00:00:00Z',
  };
  assert.equal(evaluateAlertTrigger(aboveAlert, quote), true);

  const dropAlert: PriceAlert = {
    ...aboveAlert,
    id: 'a2',
    condition: 'pct_change_down',
    targetValue: 4,
  };
  assert.equal(evaluateAlertTrigger(dropAlert, quote), true);

  const inactiveAlert: PriceAlert = { ...aboveAlert, active: false };
  assert.equal(evaluateAlertTrigger(inactiveAlert, quote), false);
});

test('formatting helpers handle null and compact values cleanly', () => {
  assert.equal(formatCurrency(null, 'INR'), '—');
  assert.equal(formatCompactNumber(2_450_000_000, 'USD'), '$2.45B');
  assert.ok(formatCurrency(1234.5, 'USD').includes('$1,234.50'));
});
