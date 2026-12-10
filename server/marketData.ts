import type {
  AssetCategory,
  AssetChartData,
  ChartPoint,
  MarketQuote,
  MarketStatus,
  ProviderHealth,
} from '../src/types/finance.ts';

export interface TrackedSymbolMeta {
  symbol: string;
  name: string;
  shortName: string;
  category: AssetCategory;
  exchange: string;
  currency: 'INR' | 'USD';
  yahooSymbol?: string;
  coingeckoId?: string;
  binanceSymbol?: string;
  isBenchmark?: boolean;
}

export const TRACKED_SYMBOLS: TrackedSymbolMeta[] = [
  // 11 Main Dashboard Benchmarks
  {
    symbol: '^NSEI',
    name: 'NIFTY 50',
    shortName: 'NIFTY 50',
    category: 'index_in',
    exchange: 'NSE',
    currency: 'INR',
    yahooSymbol: '^NSEI',
    isBenchmark: true,
  },
  {
    symbol: '^BSESN',
    name: 'BSE SENSEX',
    shortName: 'SENSEX',
    category: 'index_in',
    exchange: 'BSE',
    currency: 'INR',
    yahooSymbol: '^BSESN',
    isBenchmark: true,
  },
  {
    symbol: '^NSEBANK',
    name: 'Bank NIFTY',
    shortName: 'BANK NIFTY',
    category: 'index_in',
    exchange: 'NSE',
    currency: 'INR',
    yahooSymbol: '^NSEBANK',
    isBenchmark: true,
  },
  {
    symbol: '^IXIC',
    name: 'NASDAQ Composite',
    shortName: 'NASDAQ',
    category: 'index_global',
    exchange: 'NASDAQ',
    currency: 'USD',
    yahooSymbol: '^IXIC',
    isBenchmark: true,
  },
  {
    symbol: '^GSPC',
    name: 'S&P 500',
    shortName: 'S&P 500',
    category: 'index_global',
    exchange: 'NYSE/CBOE',
    currency: 'USD',
    yahooSymbol: '^GSPC',
    isBenchmark: true,
  },
  {
    symbol: '^DJI',
    name: 'Dow Jones Industrial',
    shortName: 'DOW JONES',
    category: 'index_global',
    exchange: 'NYSE',
    currency: 'USD',
    yahooSymbol: '^DJI',
    isBenchmark: true,
  },
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    shortName: 'BTC/USD',
    category: 'crypto',
    exchange: 'Global Spot',
    currency: 'USD',
    coingeckoId: 'bitcoin',
    binanceSymbol: 'BTCUSDT',
    yahooSymbol: 'BTC-USD',
    isBenchmark: true,
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    shortName: 'ETH/USD',
    category: 'crypto',
    exchange: 'Global Spot',
    currency: 'USD',
    coingeckoId: 'ethereum',
    binanceSymbol: 'ETHUSDT',
    yahooSymbol: 'ETH-USD',
    isBenchmark: true,
  },
  {
    symbol: 'GC=F',
    name: 'Gold Futures (COMEX)',
    shortName: 'GOLD',
    category: 'commodity',
    exchange: 'COMEX',
    currency: 'USD',
    yahooSymbol: 'GC=F',
    isBenchmark: true,
  },
  {
    symbol: 'SI=F',
    name: 'Silver Futures (COMEX)',
    shortName: 'SILVER',
    category: 'commodity',
    exchange: 'COMEX',
    currency: 'USD',
    yahooSymbol: 'SI=F',
    isBenchmark: true,
  },
  {
    symbol: 'USD/INR',
    name: 'US Dollar / Indian Rupee',
    shortName: 'USD/INR',
    category: 'forex',
    exchange: 'FX Spot',
    currency: 'INR',
    yahooSymbol: 'INR=X',
    isBenchmark: true,
  },

  // Indian NSE & BSE Stocks
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries Ltd', shortName: 'RELIANCE', category: 'stock_in', exchange: 'NSE', currency: 'INR', yahooSymbol: 'RELIANCE.NS' },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services', shortName: 'TCS', category: 'stock_in', exchange: 'NSE', currency: 'INR', yahooSymbol: 'TCS.NS' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank Ltd', shortName: 'HDFCBANK', category: 'stock_in', exchange: 'NSE', currency: 'INR', yahooSymbol: 'HDFCBANK.NS' },
  { symbol: 'INFY.NS', name: 'Infosys Ltd', shortName: 'INFY', category: 'stock_in', exchange: 'NSE', currency: 'INR', yahooSymbol: 'INFY.NS' },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank Ltd', shortName: 'ICICIBANK', category: 'stock_in', exchange: 'NSE', currency: 'INR', yahooSymbol: 'ICICIBANK.NS' },
  { symbol: 'BHARTIARTL.NS', name: 'Bharti Airtel Ltd', shortName: 'BHARTIARTL', category: 'stock_in', exchange: 'NSE', currency: 'INR', yahooSymbol: 'BHARTIARTL.NS' },
  { symbol: 'SBIN.NS', name: 'State Bank of India', shortName: 'SBIN', category: 'stock_in', exchange: 'NSE', currency: 'INR', yahooSymbol: 'SBIN.NS' },
  { symbol: 'ITC.NS', name: 'ITC Ltd', shortName: 'ITC', category: 'stock_in', exchange: 'NSE', currency: 'INR', yahooSymbol: 'ITC.NS' },
  { symbol: 'LT.NS', name: 'Larsen & Toubro Ltd', shortName: 'LT', category: 'stock_in', exchange: 'NSE', currency: 'INR', yahooSymbol: 'LT.NS' },
  { symbol: 'WIPRO.NS', name: 'Wipro Ltd (BSE)', shortName: 'WIPRO.BO', category: 'stock_in', exchange: 'BSE', currency: 'INR', yahooSymbol: 'WIPRO.BO' },

  // Global Equities
  { symbol: 'NVDA', name: 'NVIDIA Corporation', shortName: 'NVDA', category: 'stock_global', exchange: 'NASDAQ', currency: 'USD', yahooSymbol: 'NVDA' },
  { symbol: 'AAPL', name: 'Apple Inc.', shortName: 'AAPL', category: 'stock_global', exchange: 'NASDAQ', currency: 'USD', yahooSymbol: 'AAPL' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', shortName: 'MSFT', category: 'stock_global', exchange: 'NASDAQ', currency: 'USD', yahooSymbol: 'MSFT' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', shortName: 'GOOGL', category: 'stock_global', exchange: 'NASDAQ', currency: 'USD', yahooSymbol: 'GOOGL' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', shortName: 'AMZN', category: 'stock_global', exchange: 'NASDAQ', currency: 'USD', yahooSymbol: 'AMZN' },
  { symbol: 'TSLA', name: 'Tesla, Inc.', shortName: 'TSLA', category: 'stock_global', exchange: 'NASDAQ', currency: 'USD', yahooSymbol: 'TSLA' },
  { symbol: 'META', name: 'Meta Platforms, Inc.', shortName: 'META', category: 'stock_global', exchange: 'NASDAQ', currency: 'USD', yahooSymbol: 'META' },
  { symbol: 'TSM', name: 'Taiwan Semiconductor Mfg.', shortName: 'TSM', category: 'stock_global', exchange: 'NYSE', currency: 'USD', yahooSymbol: 'TSM' },

  // Additional Cryptocurrencies
  { symbol: 'SOL', name: 'Solana', shortName: 'SOL/USD', category: 'crypto', exchange: 'Global Spot', currency: 'USD', coingeckoId: 'solana', binanceSymbol: 'SOLUSDT', yahooSymbol: 'SOL-USD' },
  { symbol: 'BNB', name: 'BNB', shortName: 'BNB/USD', category: 'crypto', exchange: 'Global Spot', currency: 'USD', coingeckoId: 'binancecoin', binanceSymbol: 'BNBUSDT', yahooSymbol: 'BNB-USD' },
  { symbol: 'XRP', name: 'XRP', shortName: 'XRP/USD', category: 'crypto', exchange: 'Global Spot', currency: 'USD', coingeckoId: 'ripple', binanceSymbol: 'XRPUSDT', yahooSymbol: 'XRP-USD' },
  { symbol: 'ADA', name: 'Cardano', shortName: 'ADA/USD', category: 'crypto', exchange: 'Global Spot', currency: 'USD', coingeckoId: 'cardano', binanceSymbol: 'ADAUSDT', yahooSymbol: 'ADA-USD' },
  { symbol: 'AVAX', name: 'Avalanche', shortName: 'AVAX/USD', category: 'crypto', exchange: 'Global Spot', currency: 'USD', coingeckoId: 'avalanche-2', binanceSymbol: 'AVAXUSDT', yahooSymbol: 'AVAX-USD' },
  { symbol: 'LINK', name: 'Chainlink', shortName: 'LINK/USD', category: 'crypto', exchange: 'Global Spot', currency: 'USD', coingeckoId: 'chainlink', binanceSymbol: 'LINKUSDT', yahooSymbol: 'LINK-USD' },
];

const CACHE_TTL_MS = 60_000;
const CHART_CACHE_TTL_MS = 120_000;

interface CachedItem<T> {
  data: T;
  fetchedAt: number;
}

const quoteCache = new Map<string, CachedItem<MarketQuote>>();
const chartCache = new Map<string, CachedItem<AssetChartData>>();
let trendingCryptoCache: CachedItem<{ symbol: string; name: string; rank: number; priceUsd: number | null; change24h: number | null }[]> | null = null;

const providerStatusMap: Record<string, ProviderHealth> = {
  yahoo: {
    id: 'yahoo',
    name: 'Yahoo Finance Market Feed',
    coverage: 'NSE/BSE Stocks, NIFTY/SENSEX, US Indices, Gold/Silver Futures',
    status: 'operational',
    lastChecked: null,
    latencyMs: null,
    note: 'Public delayed quote & historical OHLC endpoint (~15 min exchange delay)',
  },
  coingecko: {
    id: 'coingecko',
    name: 'CoinGecko Crypto API',
    coverage: 'Bitcoin, Ethereum, Altcoins, Market Cap & Trending Coins',
    status: 'operational',
    lastChecked: null,
    latencyMs: null,
    note: 'Free-tier spot prices & 24h market capitalization feed',
  },
  frankfurter: {
    id: 'frankfurter',
    name: 'Frankfurter / ECB Forex',
    coverage: 'USD/INR & Global FX Reference Rates',
    status: 'operational',
    lastChecked: null,
    latencyMs: null,
    note: 'European Central Bank daily FX reference rates',
  },
};

export function getProviderStatuses(): ProviderHealth[] {
  return Object.values(providerStatusMap);
}

async function fetchWithTimeout(url: string, timeoutMs = 4500, headers: Record<string, string> = {}): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RakaTrending/1.0)',
        Accept: 'application/json',
        ...headers,
      },
    });
  } finally {
    clearTimeout(id);
  }
}

function deriveMarketStatus(meta: TrackedSymbolMeta, yahooMarketState?: string): MarketStatus {
  if (meta.category === 'crypto') return '24_7';
  if (yahooMarketState === 'REGULAR') return 'open';
  if (yahooMarketState === 'CLOSED' || yahooMarketState === 'POST' || yahooMarketState === 'PRE' || yahooMarketState === 'PREPRE' || yahooMarketState === 'POSTPOST') {
    return 'closed';
  }
  return 'delayed';
}

async function fetchYahooQuote(meta: TrackedSymbolMeta): Promise<MarketQuote> {
  const targetSymbol = meta.yahooSymbol || meta.symbol;
  const start = Date.now();
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(targetSymbol)}?range=2d&interval=1d`;
    const res = await fetchWithTimeout(url, 4500);
    const latency = Date.now() - start;
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            regularMarketPrice?: number;
            chartPreviousClose?: number;
            previousClose?: number;
            regularMarketDayHigh?: number;
            regularMarketDayLow?: number;
            regularMarketVolume?: number;
            regularMarketTime?: number;
            marketState?: string;
            currency?: string;
          };
          indicators?: {
            quote?: Array<{
              close?: Array<number | null>;
              high?: Array<number | null>;
              low?: Array<number | null>;
              volume?: Array<number | null>;
            }>;
          };
        }>;
      };
    };

    const result = json.chart?.result?.[0];
    const m = result?.meta;
    if (!m || typeof m.regularMarketPrice !== 'number') {
      throw new Error('Missing quote payload');
    }

    const price = m.regularMarketPrice;
    const prev = m.chartPreviousClose ?? m.previousClose ?? null;
    const change = prev !== null ? price - prev : null;
    const changePercent = prev !== null && prev !== 0 ? ((price - prev) / prev) * 100 : null;
    const timestamp = m.regularMarketTime
      ? new Date(m.regularMarketTime * 1000).toISOString()
      : new Date().toISOString();

    providerStatusMap.yahoo = {
      ...providerStatusMap.yahoo,
      status: 'operational',
      lastChecked: new Date().toISOString(),
      latencyMs: latency,
    };

    return {
      symbol: meta.symbol,
      name: meta.name,
      shortName: meta.shortName,
      category: meta.category,
      exchange: meta.exchange,
      currency: meta.currency,
      price,
      previousClose: prev,
      change,
      changePercent,
      dayHigh: m.regularMarketDayHigh ?? null,
      dayLow: m.regularMarketDayLow ?? null,
      volume: m.regularMarketVolume ?? null,
      marketCap: null,
      marketStatus: deriveMarketStatus(meta, m.marketState),
      delayLabel: 'Delayed ~15m · Yahoo Finance',
      source: 'Yahoo Finance',
      timestamp,
    };
  } catch (err) {
    const latency = Date.now() - start;
    providerStatusMap.yahoo = {
      ...providerStatusMap.yahoo,
      status: 'degraded',
      lastChecked: new Date().toISOString(),
      latencyMs: latency,
    };

    const cached = quoteCache.get(meta.symbol);
    if (cached && cached.data.price !== null) {
      return {
        ...cached.data,
        isCached: true,
        delayLabel: `Cached (${cached.data.source})`,
      };
    }

    return {
      symbol: meta.symbol,
      name: meta.name,
      shortName: meta.shortName,
      category: meta.category,
      exchange: meta.exchange,
      currency: meta.currency,
      price: null,
      previousClose: null,
      change: null,
      changePercent: null,
      dayHigh: null,
      dayLow: null,
      volume: null,
      marketCap: null,
      marketStatus: 'unavailable',
      delayLabel: 'Feed Unavailable',
      source: 'Yahoo Finance',
      timestamp: null,
      error: err instanceof Error ? err.message : 'Unable to reach quote feed',
    };
  }
}

async function fetchCryptoBatch(metas: TrackedSymbolMeta[]): Promise<Record<string, MarketQuote>> {
  const out: Record<string, MarketQuote> = {};
  const ids = metas.map((m) => m.coingeckoId).filter(Boolean).join(',');
  const start = Date.now();
  try {
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${encodeURIComponent(ids)}&order=market_cap_desc&per_page=25&page=1&sparkline=false&price_change_percentage=24h`;
    const res = await fetchWithTimeout(url, 4500);
    const latency = Date.now() - start;
    if (!res.ok) {
      throw new Error(`CoinGecko HTTP ${res.status}`);
    }
    const items = (await res.json()) as Array<{
      id: string;
      current_price: number | null;
      price_change_24h: number | null;
      price_change_percentage_24h: number | null;
      high_24h: number | null;
      low_24h: number | null;
      total_volume: number | null;
      market_cap: number | null;
      last_updated: string | null;
    }>;

    providerStatusMap.coingecko = {
      ...providerStatusMap.coingecko,
      status: 'operational',
      lastChecked: new Date().toISOString(),
      latencyMs: latency,
    };

    for (const meta of metas) {
      const match = items.find((i) => i.id === meta.coingeckoId);
      if (match && typeof match.current_price === 'number') {
        const prev =
          match.price_change_24h !== null
            ? match.current_price - match.price_change_24h
            : null;
        out[meta.symbol] = {
          symbol: meta.symbol,
          name: meta.name,
          shortName: meta.shortName,
          category: 'crypto',
          exchange: meta.exchange,
          currency: 'USD',
          price: match.current_price,
          previousClose: prev,
          change: match.price_change_24h,
          changePercent: match.price_change_percentage_24h,
          dayHigh: match.high_24h,
          dayLow: match.low_24h,
          volume: match.total_volume,
          marketCap: match.market_cap,
          marketStatus: '24_7',
          delayLabel: 'Live · CoinGecko',
          source: 'CoinGecko',
          timestamp: match.last_updated || new Date().toISOString(),
        };
      }
    }
  } catch (err) {
    providerStatusMap.coingecko = {
      ...providerStatusMap.coingecko,
      status: 'degraded',
      lastChecked: new Date().toISOString(),
      latencyMs: Date.now() - start,
    };
    // Fallback to Yahoo Finance crypto pairs (BTC-USD, ETH-USD, etc.)
    const fallbacks = await Promise.all(metas.map((m) => fetchYahooQuote(m)));
    for (const q of fallbacks) {
      out[q.symbol] = q;
    }
    if (err instanceof Error) {
      // Keep error note on provider health only
    }
  }

  for (const meta of metas) {
    if (!out[meta.symbol]) {
      out[meta.symbol] = await fetchYahooQuote(meta);
    }
  }
  return out;
}

async function fetchUsdInrQuote(meta: TrackedSymbolMeta): Promise<MarketQuote> {
  // Prefer Yahoo intraday FX for live-ish change%, fall back to Frankfurter / open.er-api
  const yahoo = await fetchYahooQuote(meta);
  if (yahoo.price !== null) {
    providerStatusMap.frankfurter = {
      ...providerStatusMap.frankfurter,
      status: 'operational',
      lastChecked: new Date().toISOString(),
      latencyMs: providerStatusMap.yahoo.latencyMs,
    };
    return yahoo;
  }

  const start = Date.now();
  try {
    const res = await fetchWithTimeout('https://api.frankfurter.app/latest?from=USD&to=INR', 4000);
    const latency = Date.now() - start;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { date?: string; rates?: { INR?: number } };
    const rate = data.rates?.INR;
    if (typeof rate !== 'number') throw new Error('Missing INR rate');

    providerStatusMap.frankfurter = {
      ...providerStatusMap.frankfurter,
      status: 'operational',
      lastChecked: new Date().toISOString(),
      latencyMs: latency,
    };

    return {
      symbol: meta.symbol,
      name: meta.name,
      shortName: meta.shortName,
      category: 'forex',
      exchange: 'ECB FX',
      currency: 'INR',
      price: rate,
      previousClose: null,
      change: null,
      changePercent: null,
      dayHigh: null,
      dayLow: null,
      volume: null,
      marketCap: null,
      marketStatus: 'delayed',
      delayLabel: 'Daily Reference · Frankfurter ECB',
      source: 'Frankfurter ECB',
      timestamp: data.date ? `${data.date}T16:00:00Z` : new Date().toISOString(),
    };
  } catch (err) {
    providerStatusMap.frankfurter = {
      ...providerStatusMap.frankfurter,
      status: 'offline',
      lastChecked: new Date().toISOString(),
      latencyMs: Date.now() - start,
    };
    return {
      ...yahoo,
      error: err instanceof Error ? err.message : 'FX feed unavailable',
    };
  }
}

export async function getAllTrackedQuotes(forceRefresh = false): Promise<MarketQuote[]> {
  const now = Date.now();
  const missingMetas: TrackedSymbolMeta[] = [];

  for (const meta of TRACKED_SYMBOLS) {
    const cached = quoteCache.get(meta.symbol);
    if (forceRefresh || !cached || now - cached.fetchedAt > CACHE_TTL_MS) {
      missingMetas.push(meta);
    }
  }

  if (missingMetas.length > 0) {
    const cryptoMetas = missingMetas.filter((m) => m.category === 'crypto');
    const fxMetas = missingMetas.filter((m) => m.symbol === 'USD/INR');
    const yahooMetas = missingMetas.filter(
      (m) => m.category !== 'crypto' && m.symbol !== 'USD/INR',
    );

    const [cryptoQuotes, fxQuotes, yahooQuotes] = await Promise.all([
      cryptoMetas.length > 0
        ? fetchCryptoBatch(cryptoMetas)
        : Promise.resolve({} as Record<string, MarketQuote>),
      Promise.all(fxMetas.map((m) => fetchUsdInrQuote(m))),
      Promise.all(yahooMetas.map((m) => fetchYahooQuote(m))),
    ]);

    for (const q of Object.values(cryptoQuotes)) {
      quoteCache.set(q.symbol, { data: q, fetchedAt: now });
    }
    for (const q of fxQuotes) {
      quoteCache.set(q.symbol, { data: q, fetchedAt: now });
    }
    for (const q of yahooQuotes) {
      quoteCache.set(q.symbol, { data: q, fetchedAt: now });
    }
  }

  return TRACKED_SYMBOLS.map((meta) => quoteCache.get(meta.symbol)!.data);
}

export async function getQuoteForSymbol(symbol: string): Promise<MarketQuote> {
  const known = TRACKED_SYMBOLS.find(
    (m) => m.symbol.toUpperCase() === symbol.toUpperCase(),
  );
  if (known) {
    const all = await getAllTrackedQuotes();
    return all.find((q) => q.symbol === known.symbol)!;
  }

  const cached = quoteCache.get(symbol);
  if (cached && Date.now() - cached.fetchedAt <= CACHE_TTL_MS) {
    return cached.data;
  }

  const adHocMeta: TrackedSymbolMeta = {
    symbol: symbol.toUpperCase(),
    name: symbol.toUpperCase(),
    shortName: symbol.toUpperCase(),
    category: symbol.endsWith('.NS') || symbol.endsWith('.BO') ? 'stock_in' : 'stock_global',
    exchange: symbol.endsWith('.NS') ? 'NSE' : symbol.endsWith('.BO') ? 'BSE' : 'Global',
    currency: symbol.endsWith('.NS') || symbol.endsWith('.BO') ? 'INR' : 'USD',
    yahooSymbol: symbol,
  };
  const quote = await fetchYahooQuote(adHocMeta);
  quoteCache.set(symbol, { data: quote, fetchedAt: Date.now() });
  return quote;
}

export async function getAssetChart(
  symbol: string,
  range: '1D' | '1W' | '1M' | '1Y' = '1M',
): Promise<AssetChartData> {
  const cacheKey = `${symbol}:${range}`;
  const cached = chartCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt <= CHART_CACHE_TTL_MS) {
    return cached.data;
  }

  const meta = TRACKED_SYMBOLS.find(
    (m) => m.symbol.toUpperCase() === symbol.toUpperCase(),
  );
  const currency: 'INR' | 'USD' = meta?.currency ?? (symbol.endsWith('.NS') || symbol.endsWith('.BO') ? 'INR' : 'USD');

  // If crypto and CoinGecko ID exists, try CoinGecko or Yahoo Finance OHLC
  const yahooTarget = meta?.yahooSymbol || (meta?.symbol === 'USD/INR' ? 'INR=X' : symbol);
  const yahooRange = range === '1D' ? '1d' : range === '1W' ? '5d' : range === '1M' ? '1mo' : '1y';
  const yahooInterval = range === '1D' ? '15m' : range === '1W' ? '1h' : '1d';

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooTarget)}?range=${yahooRange}&interval=${yahooInterval}`;
    const res = await fetchWithTimeout(url, 4500);
    if (!res.ok) {
      throw new Error(`Chart feed HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          timestamp?: number[];
          indicators?: {
            quote?: Array<{
              open?: Array<number | null>;
              high?: Array<number | null>;
              low?: Array<number | null>;
              close?: Array<number | null>;
              volume?: Array<number | null>;
            }>;
          };
        }>;
      };
    };

    const result = json.chart?.result?.[0];
    const timestamps = result?.timestamp ?? [];
    const q = result?.indicators?.quote?.[0];
    const points: ChartPoint[] = [];

    for (let i = 0; i < timestamps.length; i++) {
      const c = q?.close?.[i];
      if (typeof c !== 'number' || Number.isNaN(c)) continue;
      const o = typeof q?.open?.[i] === 'number' ? q.open[i]! : c;
      const h = typeof q?.high?.[i] === 'number' ? q.high[i]! : Math.max(o, c);
      const l = typeof q?.low?.[i] === 'number' ? q.low[i]! : Math.min(o, c);
      const dt = new Date(timestamps[i] * 1000);
      const label =
        range === '1D'
          ? dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
          : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      points.push({
        time: dt.toISOString(),
        label,
        open: o,
        high: h,
        low: l,
        close: c,
        volume: typeof q?.volume?.[i] === 'number' ? q.volume[i]! : undefined,
      });
    }

    if (points.length === 0) {
      throw new Error('No historical bars returned');
    }

    const payload: AssetChartData = {
      symbol,
      range,
      currency,
      source: 'Yahoo Finance',
      delayLabel: 'Historical OHLC · Yahoo Finance',
      points,
    };
    chartCache.set(cacheKey, { data: payload, fetchedAt: Date.now() });
    return payload;
  } catch (err) {
    // Fallback for crypto via CoinGecko market_chart
    if (meta?.coingeckoId) {
      try {
        const days = range === '1D' ? '1' : range === '1W' ? '7' : range === '1M' ? '30' : '365';
        const cgUrl = `https://api.coingecko.com/api/v3/coins/${meta.coingeckoId}/market_chart?vs_currency=usd&days=${days}`;
        const cgRes = await fetchWithTimeout(cgUrl, 4500);
        if (cgRes.ok) {
          const cgData = (await cgRes.json()) as { prices?: [number, number][] };
          const prices = cgData.prices ?? [];
          const step = Math.max(1, Math.floor(prices.length / 60));
          const points: ChartPoint[] = [];
          for (let i = 0; i < prices.length; i += step) {
            const [ts, p] = prices[i];
            const dt = new Date(ts);
            points.push({
              time: dt.toISOString(),
              label:
                range === '1D'
                  ? dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                  : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
              open: p,
              high: p,
              low: p,
              close: p,
            });
          }
          if (points.length > 0) {
            const payload: AssetChartData = {
              symbol,
              range,
              currency: 'USD',
              source: 'CoinGecko',
              delayLabel: 'Historical · CoinGecko',
              points,
            };
            chartCache.set(cacheKey, { data: payload, fetchedAt: Date.now() });
            return payload;
          }
        }
      } catch {
        // Ignore and fall through to clean error payload
      }
    }

    return {
      symbol,
      range,
      currency,
      source: 'Yahoo Finance',
      delayLabel: 'Chart Unavailable',
      points: [],
      error: err instanceof Error ? err.message : 'Unable to load chart data',
    };
  }
}

export async function searchAssets(query: string): Promise<MarketQuote[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const localMatches = TRACKED_SYMBOLS.filter(
    (m) =>
      m.symbol.toLowerCase().includes(q) ||
      m.shortName.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q),
  );

  const allQuotes = await getAllTrackedQuotes();
  const matchedLocalQuotes = allQuotes.filter((quote) =>
    localMatches.some((m) => m.symbol === quote.symbol),
  );

  if (matchedLocalQuotes.length >= 4 || q.length < 2) {
    return matchedLocalQuotes;
  }

  // Also query Yahoo Finance autosuggest for arbitrary NSE/BSE/Global tickers
  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=6&newsCount=0`;
    const res = await fetchWithTimeout(url, 3500);
    if (!res.ok) return matchedLocalQuotes;
    const json = (await res.json()) as {
      quotes?: Array<{
        symbol?: string;
        shortname?: string;
        longname?: string;
        exchange?: string;
        quoteType?: string;
      }>;
    };

    const extraSymbols = (json.quotes ?? [])
      .filter((item) => item.symbol && !matchedLocalQuotes.some((m) => m.symbol === item.symbol))
      .slice(0, 4);

    const fetchedExtras = await Promise.all(
      extraSymbols.map((item) => getQuoteForSymbol(item.symbol!)),
    );
    return [...matchedLocalQuotes, ...fetchedExtras];
  } catch {
    return matchedLocalQuotes;
  }
}

export async function getTrendingCrypto() {
  if (trendingCryptoCache && Date.now() - trendingCryptoCache.fetchedAt <= 180_000) {
    return trendingCryptoCache.data;
  }
  try {
    const res = await fetchWithTimeout('https://api.coingecko.com/api/v3/search/trending', 4000);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      coins?: Array<{
        item?: {
          id?: string;
          name?: string;
          symbol?: string;
          market_cap_rank?: number;
          data?: {
            price?: number;
            price_change_percentage_24h?: { usd?: number };
          };
        };
      }>;
    };

    const list = (data.coins ?? []).slice(0, 6).map((c, idx) => ({
      symbol: (c.item?.symbol ?? 'COIN').toUpperCase(),
      name: c.item?.name ?? 'Trending Asset',
      rank: c.item?.market_cap_rank ?? idx + 1,
      priceUsd: typeof c.item?.data?.price === 'number' ? c.item.data.price : null,
      change24h:
        typeof c.item?.data?.price_change_percentage_24h?.usd === 'number'
          ? c.item.data.price_change_percentage_24h.usd
          : null,
    }));

    trendingCryptoCache = { data: list, fetchedAt: Date.now() };
    return list;
  } catch {
    return [];
  }
}
