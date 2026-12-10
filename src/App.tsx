/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CandlestickChart,
  Home,
  Newspaper,
  Star,
  User,
} from 'lucide-react';
import { HomeView } from './components/HomeView';
import { LegalModal, QuickAlertModal } from './components/LegalModal';
import { MarketsView } from './components/MarketsView';
import { NewsAndAiView } from './components/NewsAndAiView';
import { PortfolioView } from './components/PortfolioView';
import { ProfileAdminView } from './components/ProfileAdminView';
import { WatchlistView } from './components/WatchlistView';
import type {
  AlertCondition,
  AssetChartData,
  FeaturedTrend,
  ManagedNewsCategory,
  MarketCalendarEvent,
  MarketQuote,
  NewsArticle,
  PortfolioHolding,
  PriceAlert,
  UserProfile,
  WatchlistEntry,
} from './types/finance';

type NavTab = 'home' | 'markets' | 'news' | 'watchlist' | 'portfolio' | 'profile';

const GUEST_WATCHLIST_KEY = 'raka_guest_watchlist_v1';
const GUEST_PORTFOLIO_KEY = 'raka_guest_portfolio_v1';
const GUEST_ALERTS_KEY = 'raka_guest_alerts_v1';
const THEME_KEY = 'raka_theme_v1';

const DEFAULT_GUEST_WATCHLIST: WatchlistEntry[] = [
  { symbol: '^NSEI', addedAt: '2026-12-10T00:00:00Z' },
  { symbol: 'BTC', addedAt: '2026-12-10T00:00:00Z' },
  { symbol: 'GC=F', addedAt: '2026-12-10T00:00:00Z' },
  { symbol: 'NVDA', addedAt: '2026-12-10T00:00:00Z' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [focusAi, setFocusAi] = useState(false);

  // Dark / Light theme state synced with <html class="dark">
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  // Market data state
  const [quotes, setQuotes] = useState<MarketQuote[]>([]);
  const [loadingQuotes, setLoadingQuotes] = useState(true);
  const [quotesError, setQuotesError] = useState<string | null>(null);
  const [trendingCrypto, setTrendingCrypto] = useState<
    { symbol: string; name: string; rank: number; priceUsd: number | null; change24h: number | null }[]
  >([]);
  const [featuredTrends, setFeaturedTrends] = useState<FeaturedTrend[]>([]);
  const [enabledCategories, setEnabledCategories] = useState<ManagedNewsCategory[]>([]);

  // Chart state
  const [selectedSymbol, setSelectedSymbol] = useState('^NSEI');
  const [chartRange, setChartRange] = useState<'1D' | '1W' | '1M' | '1Y'>('1M');
  const [chartData, setChartData] = useState<AssetChartData | null>(null);
  const [loadingChart, setLoadingChart] = useState(false);

  // News & Calendar state
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loadingNews, setLoadingNews] = useState(true);
  const [calendarEvents, setCalendarEvents] = useState<MarketCalendarEvent[]>([]);

  // Auth & Private User state (token kept strictly in React memory)
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_WATCHLIST_KEY);
      return raw ? (JSON.parse(raw) as WatchlistEntry[]) : DEFAULT_GUEST_WATCHLIST;
    } catch {
      return DEFAULT_GUEST_WATCHLIST;
    }
  });

  const [portfolio, setPortfolio] = useState<PortfolioHolding[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_PORTFOLIO_KEY);
      return raw ? (JSON.parse(raw) as PortfolioHolding[]) : [];
    } catch {
      return [];
    }
  });

  const [alerts, setAlerts] = useState<PriceAlert[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_ALERTS_KEY);
      return raw ? (JSON.parse(raw) as PriceAlert[]) : [];
    } catch {
      return [];
    }
  });

  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [alertModalQuote, setAlertModalQuote] = useState<MarketQuote | null>(null);

  const loadOverview = useCallback(async (refresh = false) => {
    setLoadingQuotes(true);
    setQuotesError(null);
    try {
      const res = await fetch(`/api/markets/overview${refresh ? '?refresh=1' : ''}`);
      if (!res.ok) throw new Error('Market feed request failed.');
      const data = await res.json();
      setQuotes(data.quotes || []);
      setTrendingCrypto(data.trendingCrypto || []);
      setFeaturedTrends(data.featuredTrends || []);
      setEnabledCategories(data.enabledCategories || []);
    } catch (err) {
      setQuotesError(err instanceof Error ? err.message : 'Unable to fetch market overview.');
    } finally {
      setLoadingQuotes(false);
    }
  }, []);

  const loadChart = useCallback(async (sym: string, range: '1D' | '1W' | '1M' | '1Y') => {
    setLoadingChart(true);
    try {
      const res = await fetch(
        `/api/markets/chart?symbol=${encodeURIComponent(sym)}&range=${range}`,
      );
      const data = (await res.json()) as AssetChartData;
      setChartData(data);
    } catch (err) {
      setChartData({
        symbol: sym,
        range,
        currency: 'USD',
        source: 'RAKA Feed',
        delayLabel: 'Unavailable',
        points: [],
        error: err instanceof Error ? err.message : 'Failed to load chart',
      });
    } finally {
      setLoadingChart(false);
    }
  }, []);

  const loadNewsAndCalendar = useCallback(async (refresh = false) => {
    setLoadingNews(true);
    try {
      const [newsRes, calRes] = await Promise.all([
        fetch(`/api/news${refresh ? '?refresh=1' : ''}`),
        fetch('/api/calendar'),
      ]);
      if (newsRes.ok) {
        const newsJson = await newsRes.json();
        setArticles(newsJson.articles || []);
        if (newsJson.categories) setEnabledCategories(newsJson.categories);
      }
      if (calRes.ok) {
        const calJson = await calRes.json();
        setCalendarEvents(calJson.events || []);
      }
    } finally {
      setLoadingNews(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
    void loadNewsAndCalendar();
  }, [loadOverview, loadNewsAndCalendar]);

  useEffect(() => {
    void loadChart(selectedSymbol, chartRange);
  }, [selectedSymbol, chartRange, loadChart]);

  // Persist guest state to localStorage when unauthenticated
  useEffect(() => {
    if (!authToken) {
      try {
        localStorage.setItem(GUEST_WATCHLIST_KEY, JSON.stringify(watchlist));
        localStorage.setItem(GUEST_PORTFOLIO_KEY, JSON.stringify(portfolio));
        localStorage.setItem(GUEST_ALERTS_KEY, JSON.stringify(alerts));
      } catch {
        // ignore
      }
    }
  }, [authToken, watchlist, portfolio, alerts]);

  const loadAuthedUserData = useCallback(async (token: string) => {
    const res = await fetch('/api/user/data', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setWatchlist(data.watchlist || []);
      setPortfolio(data.portfolio || []);
      setAlerts(data.alerts || []);
    }
  }, []);

  const handleAuthSuccess = (u: UserProfile, token: string) => {
    setUser(u);
    setAuthToken(token);
    void loadAuthedUserData(token);
  };

  const handleLogout = () => {
    setUser(null);
    setAuthToken(null);
    try {
      const rawW = localStorage.getItem(GUEST_WATCHLIST_KEY);
      const rawP = localStorage.getItem(GUEST_PORTFOLIO_KEY);
      const rawA = localStorage.getItem(GUEST_ALERTS_KEY);
      setWatchlist(rawW ? JSON.parse(rawW) : DEFAULT_GUEST_WATCHLIST);
      setPortfolio(rawP ? JSON.parse(rawP) : []);
      setAlerts(rawA ? JSON.parse(rawA) : []);
    } catch {
      setWatchlist(DEFAULT_GUEST_WATCHLIST);
      setPortfolio([]);
      setAlerts([]);
    }
  };

  const handleToggleWatchlist = async (symbol: string) => {
    if (authToken) {
      const res = await fetch('/api/user/watchlist/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ symbol }),
      });
      if (res.ok) {
        const data = await res.json();
        setWatchlist(data.watchlist || []);
      }
      return;
    }
    setWatchlist((prev) =>
      prev.some((w) => w.symbol === symbol)
        ? prev.filter((w) => w.symbol !== symbol)
        : [{ symbol, addedAt: new Date().toISOString() }, ...prev],
    );
  };

  const handleAddHolding = async (payload: {
    symbol: string;
    name: string;
    category: MarketQuote['category'];
    currency: 'INR' | 'USD';
    quantity: number;
    buyPrice: number;
    notes?: string;
  }) => {
    if (authToken) {
      const res = await fetch('/api/user/portfolio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add holding.');
      setPortfolio(data.portfolio || []);
      return;
    }

    setPortfolio((prev) => [
      {
        ...payload,
        id: `guest-h-${Date.now()}`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleRemoveHolding = async (id: string) => {
    if (authToken) {
      const res = await fetch(`/api/user/portfolio/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPortfolio(data.portfolio || []);
      }
      return;
    }
    setPortfolio((prev) => prev.filter((h) => h.id !== id));
  };

  const handleCreateAlert = async (payload: {
    symbol: string;
    name: string;
    condition: AlertCondition;
    targetValue: number;
    currency: 'INR' | 'USD';
  }) => {
    if (authToken) {
      const res = await fetch('/api/user/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save alert.');
      setAlerts(data.alerts || []);
      return;
    }

    setAlerts((prev) => [
      {
        ...payload,
        id: `guest-al-${Date.now()}`,
        active: true,
        triggered: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleToggleAlert = async (id: string) => {
    if (authToken) {
      const res = await fetch(`/api/user/alerts/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAlerts(data.alerts || []);
      }
      return;
    }
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a)),
    );
  };

  const handleDeleteAlert = async (id: string) => {
    if (authToken) {
      const res = await fetch(`/api/user/alerts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAlerts(data.alerts || []);
      }
      return;
    }
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const handleUpdateNotifications = async (
    settings: Partial<UserProfile['notificationSettings']>,
  ) => {
    if (!authToken) return;
    const res = await fetch('/api/user/notifications', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
    }
  };

  const watchlistSymbols = useMemo(
    () => new Set(watchlist.map((w) => w.symbol)),
    [watchlist],
  );

  const techNews = useMemo(
    () => articles.filter((a) => a.category === 'trending_tech'),
    [articles],
  );

  const navigateTab = (tab: NavTab) => {
    setFocusAi(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const bottomTabs: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'markets', label: 'Markets', icon: CandlestickChart },
    { id: 'news', label: 'News', icon: Newspaper },
    { id: 'watchlist', label: 'Watchlist', icon: Star },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#060B16] dark:text-slate-100">
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (5 Concise Nav Links) — Zone 3 (1 Primary Action) */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#060B16]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateTab('home')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 font-display"
          >
            RAKA Trending
          </button>

          <nav
            aria-label="Desktop Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {bottomTabs.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  activeTab === item.id
                    ? 'border-blue-600 text-slate-900 dark:text-white'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigateTab('profile')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
            >
              {user ? user.name.split(' ')[0] : 'Profile'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
        {quotesError && (
          <div className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-center justify-between gap-4 text-sm text-amber-800 dark:text-amber-200">
            <span>{quotesError}</span>
            <button
              type="button"
              onClick={() => loadOverview(true)}
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium"
            >
              Retry
            </button>
          </div>
        )}

        {activeTab === 'home' && (
          <HomeView
            quotes={quotes}
            loadingQuotes={loadingQuotes}
            selectedSymbol={selectedSymbol}
            onSelectSymbol={(sym) => setSelectedSymbol(sym)}
            chartData={chartData}
            loadingChart={loadingChart}
            chartRange={chartRange}
            onChartRangeChange={setChartRange}
            onRetryChart={() => loadChart(selectedSymbol, chartRange)}
            onRefreshQuotes={() => loadOverview(true)}
            watchlistSymbols={watchlistSymbols}
            onToggleWatchlist={handleToggleWatchlist}
            onOpenAlertModal={(q) => setAlertModalQuote(q)}
            featuredTrends={featuredTrends}
            techNews={techNews}
            onNavigateTab={navigateTab}
            onOpenAiPanel={() => {
              setFocusAi(true);
              setActiveTab('news');
            }}
          />
        )}

        {activeTab === 'markets' && (
          <MarketsView
            quotes={quotes}
            trendingCrypto={trendingCrypto}
            selectedSymbol={selectedSymbol}
            onSelectSymbol={(sym) => setSelectedSymbol(sym)}
            chartData={chartData}
            loadingChart={loadingChart}
            chartRange={chartRange}
            onChartRangeChange={setChartRange}
            onRetryChart={() => loadChart(selectedSymbol, chartRange)}
            watchlistSymbols={watchlistSymbols}
            onToggleWatchlist={handleToggleWatchlist}
            onOpenAlertModal={(q) => setAlertModalQuote(q)}
          />
        )}

        {activeTab === 'news' && (
          <NewsAndAiView
            articles={articles}
            categories={enabledCategories}
            loadingNews={loadingNews}
            onRefreshNews={() => loadNewsAndCalendar(true)}
            calendarEvents={calendarEvents}
            quotes={quotes}
            focusAiOnMount={focusAi}
          />
        )}

        {activeTab === 'watchlist' && (
          <WatchlistView
            quotes={quotes}
            watchlist={watchlist}
            alerts={alerts}
            isAuthenticated={Boolean(authToken)}
            onToggleWatchlist={handleToggleWatchlist}
            onSelectSymbol={(sym) => {
              setSelectedSymbol(sym);
              setActiveTab('markets');
            }}
            onCreateAlert={handleCreateAlert}
            onToggleAlert={handleToggleAlert}
            onDeleteAlert={handleDeleteAlert}
            onNavigateProfile={() => navigateTab('profile')}
          />
        )}

        {activeTab === 'portfolio' && (
          <PortfolioView
            quotes={quotes}
            holdings={portfolio}
            isAuthenticated={Boolean(authToken)}
            onAddHolding={handleAddHolding}
            onRemoveHolding={handleRemoveHolding}
            onNavigateProfile={() => navigateTab('profile')}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileAdminView
            user={user}
            authToken={authToken}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onUpdateNotifications={handleUpdateNotifications}
            onOpenLegal={(doc) => setLegalDoc(doc)}
            onPlatformConfigUpdated={() => {
              void loadOverview(true);
              void loadNewsAndCalendar(true);
            }}
          />
        )}
      </main>

      {/* Quiet Footer (Desktop) */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800/80 py-5 px-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>
            RAKA Trending · Informational market intelligence. Delayed exchange data is labeled clearly.
          </span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Terms of Service
            </button>
          </div>
        </div>
      </footer>

      {/* Bottom Navigation Bar (Fixed on Mobile/Tablet, compact 56px height) */}
      <nav
        aria-label="Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#060B16]/95 backdrop-blur-md grid grid-cols-6 items-center"
      >
        {bottomTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTab(tab.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-0.5">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
      <QuickAlertModal
        quote={alertModalQuote}
        onClose={() => setAlertModalQuote(null)}
        onCreateAlert={handleCreateAlert}
      />
    </div>
  );
}
