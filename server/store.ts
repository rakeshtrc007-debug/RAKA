import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  FeaturedTrend,
  ManagedNewsCategory,
  NotificationSettings,
  PlatformActivity,
  PortfolioHolding,
  PriceAlert,
  UserProfile,
  WatchlistEntry,
} from '../src/types/finance.ts';

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface StoreState {
  users: StoredUser[];
  adminCredential: {
    passwordHash: string;
    claimedBy: string;
    claimedAt: string;
  } | null;
  watchlists: Record<string, WatchlistEntry[]>;
  portfolios: Record<string, PortfolioHolding[]>;
  alerts: Record<string, PriceAlert[]>;
  newsCategories: ManagedNewsCategory[];
  featuredTrends: FeaturedTrend[];
  activityLog: PlatformActivity[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'raka-store.json');

const SESSION_SECRET =
  process.env.RAKA_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DEFAULT_STORE: StoreState = {
  users: [],
  adminCredential: null,
  watchlists: {},
  portfolios: {},
  alerts: {},
  newsCategories: [
    {
      id: 'cat-1',
      slug: 'indian_business',
      name: 'Indian Business News',
      description: 'NSE/BSE corporate developments, RBI policy, and domestic sector coverage.',
      enabled: true,
    },
    {
      id: 'cat-2',
      slug: 'global_finance',
      name: 'Global Financial News',
      description: 'US equities, Fed policy, Treasury yields, and global capital flows.',
      enabled: true,
    },
    {
      id: 'cat-3',
      slug: 'company_updates',
      name: 'Company Updates',
      description: 'Quarterly earnings, M&A announcements, and executive leadership shifts.',
      enabled: true,
    },
    {
      id: 'cat-4',
      slug: 'economy_events',
      name: 'Economy & Financial Events',
      description: 'CPI inflation prints, GDP growth, trade balances, and central bank commentary.',
      enabled: true,
    },
    {
      id: 'cat-5',
      slug: 'trending_tech',
      name: 'Trending Technology & AI',
      description: 'Artificial intelligence breakthroughs, semiconductor supply, and global startups.',
      enabled: true,
    },
  ],
  featuredTrends: [
    {
      id: 'trend-1',
      title: 'Indian Banking & NIFTY Momentum',
      topic: 'India Equities',
      summary: 'Tracking credit growth, NIM stability, and FII flows across Bank NIFTY leaders.',
      symbol: '^NSEBANK',
      active: true,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'trend-2',
      title: 'AI Compute & Semiconductor Capex',
      topic: 'Trending Tech',
      summary: 'Global hyperscaler data-center buildouts driving NVDA, TSM, and NASDAQ leadership.',
      symbol: 'NVDA',
      active: true,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'trend-3',
      title: 'Gold & Silver Safe-Haven Demand',
      topic: 'Precious Metals',
      summary: 'Central bank bullion accumulation and real-yield sensitivity across COMEX metals.',
      symbol: 'GC=F',
      active: true,
      updatedAt: new Date().toISOString(),
    },
  ],
  activityLog: [
    {
      id: 'act-init',
      timestamp: new Date().toISOString(),
      actor: 'System',
      action: 'PLATFORM_READY',
      detail: 'RAKA Trending market & analytics services initialized.',
    },
  ],
};

let memoryStore: StoreState | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function ensureStoreLoaded(): Promise<StoreState> {
  if (memoryStore) return memoryStore;
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    memoryStore = {
      users: parsed.users ?? [],
      adminCredential: parsed.adminCredential ?? null,
      watchlists: parsed.watchlists ?? {},
      portfolios: parsed.portfolios ?? {},
      alerts: parsed.alerts ?? {},
      newsCategories:
        parsed.newsCategories && parsed.newsCategories.length > 0
          ? parsed.newsCategories
          : DEFAULT_STORE.newsCategories,
      featuredTrends:
        parsed.featuredTrends && parsed.featuredTrends.length > 0
          ? parsed.featuredTrends
          : DEFAULT_STORE.featuredTrends,
      activityLog: parsed.activityLog ?? DEFAULT_STORE.activityLog,
    };
  } catch {
    memoryStore = structuredClone(DEFAULT_STORE);
  }
  return memoryStore;
}

async function persistStore(): Promise<void> {
  if (!memoryStore) return;
  const snapshot = JSON.stringify(memoryStore, null, 2);
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = `${STORE_PATH}.tmp`;
    await fs.writeFile(tmpPath, snapshot, 'utf8');
    await fs.rename(tmpPath, STORE_PATH);
  });
  await writeQueue;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: 'user' | 'admin';
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.userId || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function sanitizeUser(u: StoredUser): UserProfile {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
    notificationSettings: u.notificationSettings,
  };
}

export async function recordActivity(actor: string, action: string, detail: string) {
  const store = await ensureStoreLoaded();
  store.activityLog.unshift({
    id: `act-${crypto.randomUUID()}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    detail,
  });
  if (store.activityLog.length > 60) {
    store.activityLog = store.activityLog.slice(0, 60);
  }
  await persistStore();
}

export async function registerUser(email: string, name: string, password: string) {
  const store = await ensureStoreLoaded();
  const normalized = email.trim().toLowerCase();
  if (store.users.some((u) => u.email === normalized)) {
    throw new Error('An account with this email already exists.');
  }

  const now = new Date().toISOString();
  const isFirstUser = store.users.length === 0;
  const newUser: StoredUser = {
    id: `usr-${crypto.randomUUID()}`,
    email: normalized,
    name: name.trim(),
    passwordHash: hashPassword(password),
    role: isFirstUser ? 'admin' : 'user',
    createdAt: now,
    lastLoginAt: now,
    notificationSettings: {
      priceAlertsEnabled: true,
      dailyDigestEnabled: true,
      aiSignalsEnabled: true,
      pushPermission: 'default',
    },
  };

  store.users.push(newUser);
  store.watchlists[newUser.id] = [
    { symbol: '^NSEI', addedAt: now },
    { symbol: 'BTC', addedAt: now },
    { symbol: 'NVDA', addedAt: now },
    { symbol: 'GC=F', addedAt: now },
  ];
  store.portfolios[newUser.id] = [];
  store.alerts[newUser.id] = [];

  await recordActivity(normalized, 'USER_REGISTERED', `Account created (${newUser.role})`);
  return {
    user: sanitizeUser(newUser),
    token: signSessionToken({ userId: newUser.id, email: newUser.email, role: newUser.role }),
  };
}

export async function loginUser(email: string, password: string) {
  const store = await ensureStoreLoaded();
  const normalized = email.trim().toLowerCase();
  const user = store.users.find((u) => u.email === normalized);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new Error('Invalid email or password.');
  }
  user.lastLoginAt = new Date().toISOString();
  await recordActivity(user.email, 'USER_LOGIN', 'Signed in to RAKA Trending');
  return {
    user: sanitizeUser(user),
    token: signSessionToken({ userId: user.id, email: user.email, role: user.role }),
  };
}

export async function getUserById(userId: string): Promise<UserProfile | null> {
  const store = await ensureStoreLoaded();
  const user = store.users.find((u) => u.id === userId);
  return user ? sanitizeUser(user) : null;
}

export async function updateNotificationSettings(
  userId: string,
  settings: Partial<NotificationSettings>,
): Promise<UserProfile> {
  const store = await ensureStoreLoaded();
  const user = store.users.find((u) => u.id === userId);
  if (!user) throw new Error('User not found');
  user.notificationSettings = {
    ...user.notificationSettings,
    ...settings,
  };
  await persistStore();
  return sanitizeUser(user);
}

export async function getUserWatchlist(userId: string): Promise<WatchlistEntry[]> {
  const store = await ensureStoreLoaded();
  return store.watchlists[userId] ?? [];
}

export async function toggleUserWatchlist(userId: string, symbol: string): Promise<WatchlistEntry[]> {
  const store = await ensureStoreLoaded();
  const list = store.watchlists[userId] ?? [];
  const exists = list.some((w) => w.symbol === symbol);
  const next = exists
    ? list.filter((w) => w.symbol !== symbol)
    : [{ symbol, addedAt: new Date().toISOString() }, ...list];
  store.watchlists[userId] = next;
  await persistStore();
  return next;
}

export async function getUserPortfolio(userId: string): Promise<PortfolioHolding[]> {
  const store = await ensureStoreLoaded();
  return store.portfolios[userId] ?? [];
}

export async function addUserHolding(
  userId: string,
  holding: Omit<PortfolioHolding, 'id' | 'createdAt'>,
): Promise<PortfolioHolding[]> {
  const store = await ensureStoreLoaded();
  const list = store.portfolios[userId] ?? [];
  const item: PortfolioHolding = {
    ...holding,
    id: `h-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
  };
  store.portfolios[userId] = [item, ...list];
  await recordActivity(userId, 'PORTFOLIO_ADD', `Added ${holding.quantity} ${holding.symbol}`);
  return store.portfolios[userId];
}

export async function removeUserHolding(userId: string, holdingId: string): Promise<PortfolioHolding[]> {
  const store = await ensureStoreLoaded();
  const list = store.portfolios[userId] ?? [];
  store.portfolios[userId] = list.filter((h) => h.id !== holdingId);
  await persistStore();
  return store.portfolios[userId];
}

export async function getUserAlerts(userId: string): Promise<PriceAlert[]> {
  const store = await ensureStoreLoaded();
  return store.alerts[userId] ?? [];
}

export async function addUserAlert(
  userId: string,
  alert: Omit<PriceAlert, 'id' | 'createdAt' | 'triggered'>,
): Promise<PriceAlert[]> {
  const store = await ensureStoreLoaded();
  const list = store.alerts[userId] ?? [];
  const item: PriceAlert = {
    ...alert,
    id: `al-${crypto.randomUUID()}`,
    triggered: false,
    createdAt: new Date().toISOString(),
  };
  store.alerts[userId] = [item, ...list];
  await recordActivity(userId, 'ALERT_CREATED', `${alert.symbol} ${alert.condition} ${alert.targetValue}`);
  return store.alerts[userId];
}

export async function toggleOrDeleteUserAlert(
  userId: string,
  alertId: string,
  mode: 'toggle' | 'delete',
): Promise<PriceAlert[]> {
  const store = await ensureStoreLoaded();
  const list = store.alerts[userId] ?? [];
  if (mode === 'delete') {
    store.alerts[userId] = list.filter((a) => a.id !== alertId);
  } else {
    store.alerts[userId] = list.map((a) =>
      a.id === alertId ? { ...a, active: !a.active } : a,
    );
  }
  await persistStore();
  return store.alerts[userId];
}

// Admin Passcode & Claim (follows securecoder-persona Tier 2)
export async function getAdminAuthStatus() {
  const store = await ensureStoreLoaded();
  const envConfigured = Boolean(process.env.RAKA_ADMIN_PASSCODE && process.env.RAKA_ADMIN_PASSCODE.trim().length > 0);
  return {
    envConfigured,
    claimed: Boolean(store.adminCredential),
    claimedBy: store.adminCredential?.claimedBy ?? null,
  };
}

export async function claimAdminPasscode(passcode: string, actorLabel = 'Admin Owner') {
  const store = await ensureStoreLoaded();
  if (process.env.RAKA_ADMIN_PASSCODE && process.env.RAKA_ADMIN_PASSCODE.trim().length > 0) {
    throw new Error('Admin passcode is already configured via environment secrets.');
  }
  if (store.adminCredential) {
    throw new Error('Admin passcode has already been claimed.');
  }
  if (passcode.trim().length < 6) {
    throw new Error('Passcode must be at least 6 characters.');
  }
  store.adminCredential = {
    passwordHash: hashPassword(passcode.trim()),
    claimedBy: actorLabel,
    claimedAt: new Date().toISOString(),
  };
  await recordActivity(actorLabel, 'ADMIN_CLAIMED', 'First-run admin passcode claimed.');
  return signSessionToken({ userId: 'admin-console', email: actorLabel, role: 'admin' });
}

export async function verifyAdminPasscode(passcode: string) {
  const store = await ensureStoreLoaded();
  const envPass = process.env.RAKA_ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new Error('Invalid admin passcode.');
    }
    await recordActivity('Admin Console', 'ADMIN_LOGIN', 'Verified via environment passcode.');
    return signSessionToken({ userId: 'admin-console', email: 'admin@raka.local', role: 'admin' });
  }
  if (!store.adminCredential) {
    throw new Error('Admin passcode has not been claimed yet.');
  }
  if (!verifyPassword(passcode, store.adminCredential.passwordHash)) {
    throw new Error('Invalid admin passcode.');
  }
  await recordActivity('Admin Console', 'ADMIN_LOGIN', 'Signed into admin console.');
  return signSessionToken({ userId: 'admin-console', email: store.adminCredential.claimedBy, role: 'admin' });
}

export async function getPublicPlatformConfig() {
  const store = await ensureStoreLoaded();
  return {
    newsCategories: store.newsCategories,
    featuredTrends: store.featuredTrends.filter((t) => t.active),
  };
}

export async function getAdminOverview() {
  const store = await ensureStoreLoaded();
  return {
    users: store.users.map(sanitizeUser),
    newsCategories: store.newsCategories,
    featuredTrends: store.featuredTrends,
    activityLog: store.activityLog,
  };
}

export async function toggleNewsCategory(id: string) {
  const store = await ensureStoreLoaded();
  store.newsCategories = store.newsCategories.map((c) =>
    c.id === id ? { ...c, enabled: !c.enabled } : c,
  );
  await recordActivity('Admin', 'CATEGORY_UPDATED', `Toggled news category ${id}`);
  return store.newsCategories;
}

export async function upsertFeaturedTrend(
  trend: Omit<FeaturedTrend, 'id' | 'updatedAt'> & { id?: string },
) {
  const store = await ensureStoreLoaded();
  const now = new Date().toISOString();
  if (trend.id) {
    store.featuredTrends = store.featuredTrends.map((t) =>
      t.id === trend.id ? { ...t, ...trend, id: t.id, updatedAt: now } : t,
    );
  } else {
    store.featuredTrends.unshift({
      id: `trend-${crypto.randomUUID()}`,
      title: trend.title,
      topic: trend.topic,
      summary: trend.summary,
      symbol: trend.symbol,
      active: trend.active,
      updatedAt: now,
    });
  }
  await recordActivity('Admin', 'TREND_SAVED', `Saved featured trend: ${trend.title}`);
  return store.featuredTrends;
}

export async function deleteFeaturedTrend(id: string) {
  const store = await ensureStoreLoaded();
  store.featuredTrends = store.featuredTrends.filter((t) => t.id !== id);
  await recordActivity('Admin', 'TREND_REMOVED', `Removed featured trend ${id}`);
  return store.featuredTrends;
}

export async function updateUserRole(targetUserId: string, role: 'user' | 'admin') {
  const store = await ensureStoreLoaded();
  store.users = store.users.map((u) =>
    u.id === targetUserId ? { ...u, role } : u,
  );
  await recordActivity('Admin', 'USER_ROLE_CHANGED', `Updated user ${targetUserId} to ${role}`);
  return store.users.map(sanitizeUser);
}
