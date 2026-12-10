import type {
  MarketQuote,
  PortfolioHolding,
  PriceAlert,
} from '../types/finance';

export interface HoldingValuation {
  holding: PortfolioHolding;
  currentPrice: number | null;
  investedValue: number;
  currentValue: number | null;
  pnl: number | null;
  pnlPercent: number | null;
  investedInr: number;
  currentValueInr: number | null;
  pnlInr: number | null;
  allocationPercent: number;
}

export interface PortfolioSummary {
  totalInvestedInr: number;
  totalCurrentInr: number;
  totalPnlInr: number;
  totalPnlPercent: number;
  pricedCount: number;
  unpricedCount: number;
  valuations: HoldingValuation[];
}

export function computePortfolioSummary(
  holdings: PortfolioHolding[],
  quotesBySymbol: Record<string, MarketQuote>,
  usdToInrRate: number,
): PortfolioSummary {
  const safeRate = usdToInrRate > 0 ? usdToInrRate : 85;

  const rawRows = holdings.map((holding) => {
    const quote = quotesBySymbol[holding.symbol];
    const currentPrice = quote?.price ?? null;
    const investedValue = holding.quantity * holding.buyPrice;
    const currentValue = currentPrice !== null ? holding.quantity * currentPrice : null;
    const pnl = currentValue !== null ? currentValue - investedValue : null;
    const pnlPercent =
      pnl !== null && investedValue > 0 ? (pnl / investedValue) * 100 : null;

    const multiplier = holding.currency === 'USD' ? safeRate : 1;
    const investedInr = investedValue * multiplier;
    const currentValueInr = currentValue !== null ? currentValue * multiplier : null;
    const pnlInr = pnl !== null ? pnl * multiplier : null;

    return {
      holding,
      currentPrice,
      investedValue,
      currentValue,
      pnl,
      pnlPercent,
      investedInr,
      currentValueInr,
      pnlInr,
      allocationPercent: 0,
    };
  });

  const totalInvestedInr = rawRows.reduce((acc, r) => acc + r.investedInr, 0);
  const totalCurrentInr = rawRows.reduce(
    (acc, r) => acc + (r.currentValueInr !== null ? r.currentValueInr : r.investedInr),
    0,
  );
  const pricedCount = rawRows.filter((r) => r.currentValueInr !== null).length;
  const unpricedCount = rawRows.length - pricedCount;
  const totalPnlInr = rawRows.reduce((acc, r) => acc + (r.pnlInr ?? 0), 0);
  const pricedInvestedInr = rawRows.reduce(
    (acc, r) => acc + (r.currentValueInr !== null ? r.investedInr : 0),
    0,
  );
  const totalPnlPercent =
    pricedInvestedInr > 0 ? (totalPnlInr / pricedInvestedInr) * 100 : 0;

  const valuations = rawRows.map((row) => {
    const basis = row.currentValueInr ?? row.investedInr;
    return {
      ...row,
      allocationPercent: totalCurrentInr > 0 ? (basis / totalCurrentInr) * 100 : 0,
    };
  });

  return {
    totalInvestedInr,
    totalCurrentInr,
    totalPnlInr,
    totalPnlPercent,
    pricedCount,
    unpricedCount,
    valuations,
  };
}

export function evaluateAlertTrigger(
  alert: PriceAlert,
  quote: MarketQuote | undefined,
): boolean {
  if (!alert.active || !quote || quote.price === null) {
    return false;
  }
  switch (alert.condition) {
    case 'price_above':
      return quote.price >= alert.targetValue;
    case 'price_below':
      return quote.price <= alert.targetValue;
    case 'pct_change_up':
      return quote.changePercent !== null && quote.changePercent >= alert.targetValue;
    case 'pct_change_down':
      return quote.changePercent !== null && quote.changePercent <= -Math.abs(alert.targetValue);
    default:
      return false;
  }
}

export function formatCurrency(value: number | null | undefined, currency: 'INR' | 'USD'): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  const absVal = Math.abs(value);
  const maxFrac = absVal < 1 ? 4 : absVal < 100 ? 2 : 2;
  if (currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: maxFrac,
      minimumFractionDigits: 2,
    }).format(value);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: maxFrac,
    minimumFractionDigits: 2,
  }).format(value);
}

export function formatCompactNumber(value: number | null | undefined, currency?: 'INR' | 'USD'): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  const prefix = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '';
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${prefix}${(value / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${prefix}${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${prefix}${(value / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${prefix}${(value / 1e3).toFixed(1)}K`;
  return `${prefix}${value.toFixed(2)}`;
}

export function getMarketStatusLabel(status: MarketQuote['marketStatus']): string {
  switch (status) {
    case 'open':
      return 'Market Open';
    case 'closed':
      return 'Closed';
    case '24_7':
      return '24/7 Trading';
    case 'delayed':
      return 'Delayed Feed';
    case 'unavailable':
      return 'Feed Unavailable';
  }
}
