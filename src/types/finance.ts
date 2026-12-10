export type AssetCategory =
  | 'index_in'
  | 'index_global'
  | 'stock_in'
  | 'stock_global'
  | 'crypto'
  | 'commodity'
  | 'forex';

export type MarketStatus = 'open' | 'closed' | '24_7' | 'delayed' | 'unavailable';

export interface MarketQuote {
  symbol: string;
  name: string;
  shortName: string;
  category: AssetCategory;
  exchange: string;
  currency: 'INR' | 'USD';
  price: number | null;
  previousClose: number | null;
  change: number | null;
  changePercent: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  volume: number | null;
  marketCap: number | null;
  marketStatus: MarketStatus;
  delayLabel: string;
  source: string;
  timestamp: string | null;
  isCached?: boolean;
  error?: string;
}

export interface ChartPoint {
  time: string;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface AssetChartData {
  symbol: string;
  range: '1D' | '1W' | '1M' | '1Y';
  currency: 'INR' | 'USD';
  source: string;
  delayLabel: string;
  points: ChartPoint[];
  error?: string;
}

export type NewsCategorySlug =
  | 'indian_business'
  | 'global_finance'
  | 'company_updates'
  | 'economy_events'
  | 'trending_tech';

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  category: NewsCategorySlug;
  categoryLabel: string;
  source: string;
  url: string;
  publishedAt: string;
  imageUrl?: string;
}

export interface MarketCalendarEvent {
  id: string;
  date: string;
  time: string;
  region: 'India' | 'United States' | 'Global';
  title: string;
  impact: 'High' | 'Medium' | 'Low';
  category: 'Central Bank' | 'Inflation' | 'GDP & Growth' | 'Market Expiry' | 'Tech & Earnings';
  note: string;
}

export interface PortfolioHolding {
  id: string;
  symbol: string;
  name: string;
  category: AssetCategory;
  currency: 'INR' | 'USD';
  quantity: number;
  buyPrice: number;
  notes?: string;
  createdAt: string;
}

export interface WatchlistEntry {
  symbol: string;
  addedAt: string;
}

export type AlertCondition = 'price_above' | 'price_below' | 'pct_change_up' | 'pct_change_down';

export interface PriceAlert {
  id: string;
  symbol: string;
  name: string;
  condition: AlertCondition;
  targetValue: number;
  currency: 'INR' | 'USD';
  active: boolean;
  triggered: boolean;
  triggeredAt?: string;
  createdAt: string;
}

export interface NotificationSettings {
  priceAlertsEnabled: boolean;
  dailyDigestEnabled: boolean;
  aiSignalsEnabled: boolean;
  pushPermission: 'default' | 'granted' | 'denied';
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  createdAt: string;
  lastLoginAt: string;
  notificationSettings: NotificationSettings;
}

export interface ProviderHealth {
  id: string;
  name: string;
  coverage: string;
  status: 'operational' | 'degraded' | 'offline';
  lastChecked: string | null;
  latencyMs: number | null;
  note: string;
}

export interface FeaturedTrend {
  id: string;
  title: string;
  topic: string;
  summary: string;
  symbol: string;
  active: boolean;
  updatedAt: string;
}

export interface ManagedNewsCategory {
  id: string;
  slug: NewsCategorySlug;
  name: string;
  description: string;
  enabled: boolean;
}

export interface PlatformActivity {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
}

export interface AiAnalysisResponse {
  mode: 'grounded' | 'deep';
  model: string;
  summary: string;
  keyTakeaways: string[];
  uncertaintyNote: string;
  sources: { title: string; uri: string }[];
  generatedAt: string;
}
