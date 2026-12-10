import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleGenieToken, handleMarketAnalysis } from './server/aiRoutes.ts';
import {
  getAllTrackedQuotes,
  getAssetChart,
  getProviderStatuses,
  getQuoteForSymbol,
  getTrendingCrypto,
  searchAssets,
} from './server/marketData.ts';
import {
  getLatestNews,
  getMarketCalendarEvents,
  getNewsProviderStatus,
} from './server/newsData.ts';
import {
  addUserAlert,
  addUserHolding,
  claimAdminPasscode,
  deleteFeaturedTrend,
  getAdminAuthStatus,
  getAdminOverview,
  getPublicPlatformConfig,
  getUserAlerts,
  getUserById,
  getUserPortfolio,
  getUserWatchlist,
  loginUser,
  registerUser,
  removeUserHolding,
  toggleNewsCategory,
  toggleOrDeleteUserAlert,
  toggleUserWatchlist,
  updateNotificationSettings,
  updateUserRole,
  upsertFeaturedTrend,
  verifyAdminPasscode,
  verifySessionToken,
  type SessionPayload,
} from './server/store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthedRequest extends Request {
  session?: SessionPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }
  req.session = session;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.session?.role !== 'admin') {
      res.status(403).json({ error: 'Admin access required.' });
      return;
    }
    next();
  });
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public Market Data APIs
  app.get('/api/markets/overview', async (req, res) => {
    try {
      const refresh = req.query.refresh === '1';
      const [quotes, trendingCrypto, config] = await Promise.all([
        getAllTrackedQuotes(refresh),
        getTrendingCrypto(),
        getPublicPlatformConfig(),
      ]);
      res.json({
        quotes,
        trendingCrypto,
        featuredTrends: config.featuredTrends,
        enabledCategories: config.newsCategories.filter((c) => c.enabled),
        providers: [...getProviderStatuses(), getNewsProviderStatus()],
        serverTime: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load market overview.',
      });
    }
  });

  app.get('/api/markets/quote', async (req, res) => {
    const symbol = String(req.query.symbol || '').trim();
    if (!symbol) {
      res.status(400).json({ error: 'Missing symbol parameter.' });
      return;
    }
    const quote = await getQuoteForSymbol(symbol);
    res.json({ quote });
  });

  app.get('/api/markets/chart', async (req, res) => {
    const symbol = String(req.query.symbol || '^NSEI').trim();
    const rangeRaw = String(req.query.range || '1M').toUpperCase();
    const range = (['1D', '1W', '1M', '1Y'].includes(rangeRaw) ? rangeRaw : '1M') as
      | '1D'
      | '1W'
      | '1M'
      | '1Y';
    const chart = await getAssetChart(symbol, range);
    res.json(chart);
  });

  app.get('/api/markets/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) {
      res.json({ results: [] });
      return;
    }
    const results = await searchAssets(q);
    res.json({ results });
  });

  // News & Calendar APIs
  app.get('/api/news', async (req, res) => {
    try {
      const refresh = req.query.refresh === '1';
      const [articles, config] = await Promise.all([
        getLatestNews(refresh),
        getPublicPlatformConfig(),
      ]);
      const enabledSlugs = new Set(
        config.newsCategories.filter((c) => c.enabled).map((c) => c.slug),
      );
      const filtered = articles.filter((a) => enabledSlugs.has(a.category));
      res.json({
        articles: filtered,
        categories: config.newsCategories.filter((c) => c.enabled),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to fetch news.',
      });
    }
  });

  app.get('/api/calendar', (_req, res) => {
    res.json({ events: getMarketCalendarEvents() });
  });

  // Gemini AI Analysis & Genie 4 Ephemeral Token Routes
  app.post('/api/ai/market-analysis', handleMarketAnalysis);
  app.post('/api/ai/genie-token', handleGenieToken);

  // User Authentication Routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, name, password } = req.body as {
        email?: string;
        name?: string;
        password?: string;
      };
      if (!email || !email.includes('@') || !name || name.trim().length < 2 || !password || password.length < 6) {
        res.status(400).json({
          error: 'Valid email, name (min 2 chars), and password (min 6 chars) are required.',
        });
        return;
      }
      const result = await registerUser(email, name, password);
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body as { email?: string; password?: string };
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const result = await loginUser(email, password);
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid credentials.' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthedRequest, res) => {
    const user = await getUserById(req.session!.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user });
  });

  app.patch('/api/user/notifications', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const updated = await updateNotificationSettings(req.session!.userId, req.body);
      res.json({ user: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update settings.' });
    }
  });

  // Private User Watchlist, Portfolio & Price Alerts
  app.get('/api/user/data', requireAuth, async (req: AuthedRequest, res) => {
    const uid = req.session!.userId;
    const [watchlist, portfolio, alerts] = await Promise.all([
      getUserWatchlist(uid),
      getUserPortfolio(uid),
      getUserAlerts(uid),
    ]);
    res.json({ watchlist, portfolio, alerts });
  });

  app.post('/api/user/watchlist/toggle', requireAuth, async (req: AuthedRequest, res) => {
    const { symbol } = req.body as { symbol?: string };
    if (!symbol) {
      res.status(400).json({ error: 'Symbol is required.' });
      return;
    }
    const watchlist = await toggleUserWatchlist(req.session!.userId, symbol);
    res.json({ watchlist });
  });

  app.post('/api/user/portfolio', requireAuth, async (req: AuthedRequest, res) => {
    const { symbol, name, category, currency, quantity, buyPrice, notes } = req.body as {
      symbol?: string;
      name?: string;
      category?: string;
      currency?: 'INR' | 'USD';
      quantity?: number;
      buyPrice?: number;
      notes?: string;
    };
    if (
      !symbol ||
      !name ||
      typeof quantity !== 'number' ||
      quantity <= 0 ||
      typeof buyPrice !== 'number' ||
      buyPrice <= 0
    ) {
      res.status(400).json({ error: 'Valid symbol, quantity (>0), and buy price (>0) are required.' });
      return;
    }
    const portfolio = await addUserHolding(req.session!.userId, {
      symbol,
      name,
      category: (category as any) || 'stock_global',
      currency: currency === 'INR' ? 'INR' : 'USD',
      quantity,
      buyPrice,
      notes: notes?.slice(0, 140),
    });
    res.status(201).json({ portfolio });
  });

  app.delete('/api/user/portfolio/:id', requireAuth, async (req: AuthedRequest, res) => {
    const portfolio = await removeUserHolding(req.session!.userId, String(req.params.id));
    res.json({ portfolio });
  });

  app.post('/api/user/alerts', requireAuth, async (req: AuthedRequest, res) => {
    const { symbol, name, condition, targetValue, currency } = req.body as {
      symbol?: string;
      name?: string;
      condition?: 'price_above' | 'price_below' | 'pct_change_up' | 'pct_change_down';
      targetValue?: number;
      currency?: 'INR' | 'USD';
    };
    if (!symbol || !name || !condition || typeof targetValue !== 'number' || Number.isNaN(targetValue)) {
      res.status(400).json({ error: 'Valid symbol, condition, and numeric target are required.' });
      return;
    }
    const alerts = await addUserAlert(req.session!.userId, {
      symbol,
      name,
      condition,
      targetValue,
      currency: currency === 'INR' ? 'INR' : 'USD',
      active: true,
    });
    res.status(201).json({ alerts });
  });

  app.patch('/api/user/alerts/:id', requireAuth, async (req: AuthedRequest, res) => {
    const alerts = await toggleOrDeleteUserAlert(req.session!.userId, String(req.params.id), 'toggle');
    res.json({ alerts });
  });

  app.delete('/api/user/alerts/:id', requireAuth, async (req: AuthedRequest, res) => {
    const alerts = await toggleOrDeleteUserAlert(req.session!.userId, String(req.params.id), 'delete');
    res.json({ alerts });
  });

  // Admin Console Auth & Operations
  app.get('/api/admin/status', async (_req, res) => {
    res.json(await getAdminAuthStatus());
  });

  app.post('/api/admin/claim', async (req, res) => {
    try {
      const { passcode, actor } = req.body as { passcode?: string; actor?: string };
      if (!passcode) {
        res.status(400).json({ error: 'Passcode is required.' });
        return;
      }
      const token = await claimAdminPasscode(passcode, actor || 'Admin Owner');
      res.json({ token });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to claim admin access.' });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    try {
      const { passcode } = req.body as { passcode?: string };
      if (!passcode) {
        res.status(400).json({ error: 'Passcode is required.' });
        return;
      }
      const token = await verifyAdminPasscode(passcode);
      res.json({ token });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid admin passcode.' });
    }
  });

  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    const [overview, newsStatus] = await Promise.all([
      getAdminOverview(),
      Promise.resolve(getNewsProviderStatus()),
    ]);
    res.json({
      ...overview,
      providers: [...getProviderStatuses(), newsStatus],
    });
  });

  app.post('/api/admin/categories/:id/toggle', requireAdmin, async (req, res) => {
    const categories = await toggleNewsCategory(String(req.params.id));
    res.json({ newsCategories: categories });
  });

  app.post('/api/admin/trends', requireAdmin, async (req, res) => {
    const { id, title, topic, summary, symbol, active } = req.body as {
      id?: string;
      title?: string;
      topic?: string;
      summary?: string;
      symbol?: string;
      active?: boolean;
    };
    if (!title || !topic || !summary || !symbol) {
      res.status(400).json({ error: 'Title, topic, summary, and symbol are required.' });
      return;
    }
    const featuredTrends = await upsertFeaturedTrend({
      id,
      title,
      topic,
      summary,
      symbol,
      active: active ?? true,
    });
    res.json({ featuredTrends });
  });

  app.delete('/api/admin/trends/:id', requireAdmin, async (req, res) => {
    const featuredTrends = await deleteFeaturedTrend(String(req.params.id));
    res.json({ featuredTrends });
  });

  app.patch('/api/admin/users/:id/role', requireAdmin, async (req, res) => {
    const { role } = req.body as { role?: 'user' | 'admin' };
    if (role !== 'user' && role !== 'admin') {
      res.status(400).json({ error: 'Role must be user or admin.' });
      return;
    }
    const users = await updateUserRole(String(req.params.id), role);
    res.json({ users });
  });

  // Mount Vite in dev or static dist in production
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`RAKA Trending server running on http://0.0.0.0:${port}`);
  });
}

createApp();
