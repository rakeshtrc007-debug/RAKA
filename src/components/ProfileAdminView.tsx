import React, { useEffect, useState } from 'react';
import {
  Activity,
  LogOut,
  Moon,
  Shield,
  Sun,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  FeaturedTrend,
  ManagedNewsCategory,
  PlatformActivity,
  ProviderHealth,
  UserProfile,
} from '../types/finance';

interface ProfileAdminViewProps {
  user: UserProfile | null;
  authToken: string | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onAuthSuccess: (user: UserProfile, token: string) => void;
  onLogout: () => void;
  onUpdateNotifications: (settings: Partial<UserProfile['notificationSettings']>) => Promise<void>;
  onOpenLegal: (doc: 'privacy' | 'terms') => void;
  onPlatformConfigUpdated: () => void;
}

export const ProfileAdminView: React.FC<ProfileAdminViewProps> = ({
  user,
  authToken,
  theme,
  onToggleTheme,
  onAuthSuccess,
  onLogout,
  onUpdateNotifications,
  onOpenLegal,
  onPlatformConfigUpdated,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Admin panel state
  const [adminToken, setAdminToken] = useState<string | null>(
    user?.role === 'admin' ? authToken : null,
  );
  const [adminStatus, setAdminStatus] = useState<{
    envConfigured: boolean;
    claimed: boolean;
    claimedBy: string | null;
  } | null>(null);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminActor, setAdminActor] = useState('Platform Admin');
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [adminData, setAdminData] = useState<{
    users: UserProfile[];
    newsCategories: ManagedNewsCategory[];
    featuredTrends: FeaturedTrend[];
    activityLog: PlatformActivity[];
    providers: ProviderHealth[];
  } | null>(null);

  const [newTrendTitle, setNewTrendTitle] = useState('');
  const [newTrendTopic, setNewTrendTopic] = useState('');
  const [newTrendSymbol, setNewTrendSymbol] = useState('');
  const [newTrendSummary, setNewTrendSummary] = useState('');

  useEffect(() => {
    if (user?.role === 'admin' && authToken) {
      setAdminToken(authToken);
    }
  }, [user, authToken]);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((d) => setAdminStatus(d))
      .catch(() => {});
  }, []);

  const fetchAdminOverview = async (token: string) => {
    const res = await fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setAdminData(await res.json());
    }
  };

  useEffect(() => {
    if (adminToken) {
      void fetchAdminOverview(adminToken);
    }
  }, [adminToken]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        authMode === 'login' ? { email, password } : { email, name, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }
      onAuthSuccess(data.user, data.token);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminAuthError(null);
    try {
      const isClaimFlow =
        adminStatus && !adminStatus.envConfigured && !adminStatus.claimed;
      const endpoint = isClaimFlow ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: adminPasscode, actor: adminActor }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Admin access failed.');
      }
      setAdminToken(data.token);
      setAdminPasscode('');
      const st = await fetch('/api/admin/status').then((r) => r.json());
      setAdminStatus(st);
    } catch (err) {
      setAdminAuthError(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  const requestPushNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    await onUpdateNotifications({ pushPermission: perm });
  };

  const handleToggleCategory = async (catId: string) => {
    if (!adminToken) return;
    await fetch(`/api/admin/categories/${catId}/toggle`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await fetchAdminOverview(adminToken);
    onPlatformConfigUpdated();
  };

  const handleCreateTrend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !newTrendTitle || !newTrendTopic || !newTrendSymbol || !newTrendSummary) {
      return;
    }
    await fetch('/api/admin/trends', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: newTrendTitle,
        topic: newTrendTopic,
        symbol: newTrendSymbol,
        summary: newTrendSummary,
        active: true,
      }),
    });
    setNewTrendTitle('');
    setNewTrendTopic('');
    setNewTrendSymbol('');
    setNewTrendSummary('');
    await fetchAdminOverview(adminToken);
    onPlatformConfigUpdated();
  };

  const handleDeleteTrend = async (id: string) => {
    if (!adminToken) return;
    await fetch(`/api/admin/trends/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await fetchAdminOverview(adminToken);
    onPlatformConfigUpdated();
  };

  const handleRoleChange = async (uid: string, role: 'user' | 'admin') => {
    if (!adminToken) return;
    await fetch(`/api/admin/users/${uid}/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ role }),
    });
    await fetchAdminOverview(adminToken);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Profile, Settings & Admin Console
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Account security, notification preferences, theme control, and platform administration.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1628] text-sm font-medium text-slate-800 dark:text-slate-100 hover:border-blue-500 self-start"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
          {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>
      </div>

      {/* Account & Notification Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 sm:p-6 space-y-5">
          {user ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-base">
                    {user.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {user.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {user.email} · Role: {user.role}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-rose-500 hover:text-rose-500"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Notification Preferences
                </h3>

                {[
                  {
                    key: 'priceAlertsEnabled' as const,
                    label: 'Custom Price & % Change Alerts',
                    checked: user.notificationSettings.priceAlertsEnabled,
                  },
                  {
                    key: 'dailyDigestEnabled' as const,
                    label: 'Daily Market Close Digest',
                    checked: user.notificationSettings.dailyDigestEnabled,
                  },
                  {
                    key: 'aiSignalsEnabled' as const,
                    label: 'AI Macro Summary Updates',
                    checked: user.notificationSettings.aiSignalsEnabled,
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-1.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) =>
                        onUpdateNotifications({ [item.key]: e.target.checked })
                      }
                      className="w-4 h-4 accent-blue-600"
                    />
                  </label>
                ))}

                <div className="pt-2 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Browser Push Status: {user.notificationSettings.pushPermission}
                  </span>
                  <button
                    type="button"
                    onClick={requestPushNotifications}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-blue-600 hover:text-white transition-colors"
                  >
                    Enable Browser Alerts
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${
                    authMode === 'login'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError(null);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${
                    authMode === 'register'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {authMode === 'register' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rakesh Sharma"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Password (min 6 characters)
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                {authError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{authError}</p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
                >
                  <UserCheck className="w-4 h-4" />
                  {authLoading
                    ? 'Authenticating...'
                    : authMode === 'login'
                      ? 'Sign In to RAKA Trending'
                      : 'Create Private Account'}
                </button>
              </form>
            </div>
          )}
        </section>

        {/* Cross-Platform & Legal */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Privacy, Security & Disclosures
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Your private portfolio holdings, watchlists, and price alerts are isolated per user session and stored securely on the backend. Market prices from free-tier feeds may be delayed up to 15 minutes and are provided strictly for informational research.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500"
            >
              Read Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500"
            >
              Read Terms of Service
            </button>
          </div>
        </section>
      </div>

      {/* Admin Dashboard */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-5 sm:p-6 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Admin Operations Console
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage users, news categories, API provider health, featured trends, and activity logs.
              </p>
            </div>
          </div>
        </div>

        {!adminToken ? (
          <form onSubmit={handleAdminAccess} className="max-w-md space-y-3 pt-2">
            {adminStatus && !adminStatus.envConfigured && !adminStatus.claimed ? (
              <>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  First-run admin setup: choose a passcode (min 6 characters) to claim the RAKA Admin Console.
                </p>
                <label htmlFor="admin-actor-input" className="sr-only">
                  Admin Display Name
                </label>
                <input
                  id="admin-actor-input"
                  type="text"
                  value={adminActor}
                  onChange={(e) => setAdminActor(e.target.value)}
                  placeholder="Admin name"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Enter your administrator passcode to unlock platform controls.
              </p>
            )}

            <div className="flex items-center gap-2">
              <input
                type="password"
                required
                minLength={6}
                value={adminPasscode}
                onChange={(e) => setAdminPasscode(e.target.value)}
                placeholder="Admin passcode"
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium whitespace-nowrap"
              >
                {adminStatus && !adminStatus.envConfigured && !adminStatus.claimed
                  ? 'Claim Admin Access'
                  : 'Unlock Admin'}
              </button>
            </div>
            {adminAuthError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{adminAuthError}</p>
            )}
          </form>
        ) : !adminData ? (
          <p className="text-sm text-slate-500">Loading admin metrics...</p>
        ) : (
          <div className="space-y-6">
            {/* API Provider Health */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                External API Provider Status
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {adminData.providers.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {p.name}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          p.status === 'operational'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : p.status === 'degraded'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {p.coverage}
                    </p>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {p.latencyMs !== null ? `${p.latencyMs}ms` : 'Not polled'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* News Categories & Users */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Manage News Categories
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {adminData.newsCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="p-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">
                          {cat.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {cat.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleCategory(cat.id)}
                        className={`px-3 py-1 text-xs font-medium rounded-md ${
                          cat.enabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {cat.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Manage Users ({adminData.users.length})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg max-h-64 overflow-y-auto">
                  {adminData.users.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500">No registered users yet.</p>
                  ) : (
                    adminData.users.map((u) => (
                      <div
                        key={u.id}
                        className="p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {u.name}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400">{u.email}</div>
                        </div>
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as 'user' | 'admin')
                          }
                          className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white"
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Featured Trends Manager */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Manage Featured Trends
              </h3>
              <form onSubmit={handleCreateTrend} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  value={newTrendTitle}
                  onChange={(e) => setNewTrendTitle(e.target.value)}
                  placeholder="Trend title"
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={newTrendTopic}
                  onChange={(e) => setNewTrendTopic(e.target.value)}
                  placeholder="Topic (e.g. AI Tech)"
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={newTrendSymbol}
                  onChange={(e) => setNewTrendSymbol(e.target.value)}
                  placeholder="Ticker (e.g. NVDA)"
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={newTrendSummary}
                  onChange={(e) => setNewTrendSummary(e.target.value)}
                  placeholder="Short summary"
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-500"
                >
                  Publish Trend
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {adminData.featuredTrends.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {t.title} ({t.symbol})
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.topic}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTrend(t.id)}
                      aria-label={`Delete trend ${t.title}`}
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Platform Activity Log */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Platform Activity
                </h3>
              </div>
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto text-xs">
                {adminData.activityLog.slice(0, 15).map((log) => (
                  <div key={log.id} className="px-3 py-2 flex items-center justify-between gap-3">
                    <span className="text-slate-700 dark:text-slate-300">
                      <strong className="font-mono">{log.action}</strong> · {log.detail} ({log.actor})
                    </span>
                    <span className="font-mono text-slate-400 shrink-0">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
