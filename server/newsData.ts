import type {
  MarketCalendarEvent,
  NewsArticle,
  NewsCategorySlug,
  ProviderHealth,
} from '../src/types/finance.ts';

interface CachedNews {
  articles: NewsArticle[];
  fetchedAt: number;
}

let newsCache: CachedNews | null = null;
const NEWS_TTL_MS = 300_000;

const newsProviderStatus: ProviderHealth = {
  id: 'news_feeds',
  name: 'Global Financial & Tech Feeds',
  coverage: 'Economic Times, CNBC, TechCrunch & Hacker News Frontpage',
  status: 'operational',
  lastChecked: null,
  latencyMs: null,
  note: 'Server-side RSS & public API aggregation',
};

export function getNewsProviderStatus(): ProviderHealth {
  return newsProviderStatus;
}

function stripTags(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;|&#x27;/gi, "'")
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&ndash;|&mdash;/gi, '—')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeHttpUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // ignore
  }
  return '#';
}

function parseRssItems(
  xml: string,
  category: NewsCategorySlug,
  categoryLabel: string,
  sourceName: string,
  limit = 6,
): NewsArticle[] {
  const items: NewsArticle[] = [];
  const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

  for (let i = 0; i < Math.min(itemMatches.length, limit); i++) {
    const block = itemMatches[i];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const descMatch = block.match(/<description>([\s\S]*?)<\/description>/i);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

    const title = titleMatch ? stripTags(titleMatch[1]) : '';
    const url = linkMatch ? sanitizeHttpUrl(stripTags(linkMatch[1])) : '#';
    const summary = descMatch ? stripTags(descMatch[1]).slice(0, 220) : '';
    const pubDate = dateMatch ? new Date(stripTags(dateMatch[1])) : new Date();

    if (title && url !== '#') {
      items.push({
        id: `${category}-${i}-${Buffer.from(title).toString('base64').slice(0, 10)}`,
        title,
        summary: summary || 'Read full market coverage from source.',
        category,
        categoryLabel,
        source: sourceName,
        url,
        publishedAt: Number.isNaN(pubDate.getTime())
          ? new Date().toISOString()
          : pubDate.toISOString(),
      });
    }
  }

  return items;
}

async function fetchText(url: string, timeoutMs = 4500): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RakaTrending/1.0)',
        Accept: 'application/rss+xml, application/xml, text/xml, application/json',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export async function getLatestNews(forceRefresh = false): Promise<NewsArticle[]> {
  if (!forceRefresh && newsCache && Date.now() - newsCache.fetchedAt <= NEWS_TTL_MS) {
    return newsCache.articles;
  }

  const start = Date.now();
  const sources: Array<{
    url: string;
    category: NewsCategorySlug;
    categoryLabel: string;
    source: string;
    type: 'rss' | 'hn';
  }> = [
    {
      url: 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms',
      category: 'indian_business',
      categoryLabel: 'Indian Business',
      source: 'Economic Times Markets',
      type: 'rss',
    },
    {
      url: 'https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms',
      category: 'economy_events',
      categoryLabel: 'Economy & Policy',
      source: 'Economic Times Economy',
      type: 'rss',
    },
    {
      url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664',
      category: 'global_finance',
      categoryLabel: 'Global Finance',
      source: 'CNBC Finance',
      type: 'rss',
    },
    {
      url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000115',
      category: 'company_updates',
      categoryLabel: 'Company Updates',
      source: 'CNBC Companies',
      type: 'rss',
    },
    {
      url: 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=10',
      category: 'trending_tech',
      categoryLabel: 'Trending Tech & AI',
      source: 'Hacker News',
      type: 'hn',
    },
  ];

  const results = await Promise.allSettled(
    sources.map(async (src) => {
      const body = await fetchText(src.url);
      if (src.type === 'hn') {
        const parsed = JSON.parse(body) as {
          hits?: Array<{
            objectID: string;
            title?: string;
            url?: string;
            created_at?: string;
            points?: number;
          }>;
        };
        return (parsed.hits ?? [])
          .filter((h) => h.title && h.url)
          .slice(0, 6)
          .map((h) => ({
            id: `tech-${h.objectID}`,
            title: h.title!,
            summary: `Trending technology & engineering discussion (${h.points ?? 0} community points).`,
            category: src.category,
            categoryLabel: src.categoryLabel,
            source: src.source,
            url: sanitizeHttpUrl(h.url!),
            publishedAt: h.created_at || new Date().toISOString(),
          })) as NewsArticle[];
      }
      return parseRssItems(body, src.category, src.categoryLabel, src.source, 6);
    }),
  );

  const buckets: NewsArticle[][] = [];
  let succeeded = 0;

  for (const r of results) {
    if (r.status === 'fulfilled' && r.value.length > 0) {
      succeeded++;
      const sortedBucket = [...r.value].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
      );
      buckets.push(sortedBucket);
    }
  }

  const articles: NewsArticle[] = [];
  const maxLen = Math.max(0, ...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i++) {
    for (const bucket of buckets) {
      if (bucket[i]) articles.push(bucket[i]);
    }
  }

  newsProviderStatus.lastChecked = new Date().toISOString();
  newsProviderStatus.latencyMs = Date.now() - start;
  newsProviderStatus.status =
    succeeded >= 3 ? 'operational' : succeeded > 0 ? 'degraded' : 'offline';

  if (articles.length > 0) {
    newsCache = { articles, fetchedAt: Date.now() };
    return articles;
  }

  return newsCache?.articles ?? [];
}

export function getMarketCalendarEvents(): MarketCalendarEvent[] {
  return [
    {
      id: 'cal-1',
      date: '2026-12-11',
      time: '17:30 IST',
      region: 'India',
      title: 'India Industrial Production (IIP) & CPI Inflation Release',
      impact: 'High',
      category: 'Inflation',
      note: 'Key macro print influencing RBI liquidity stance and Bank NIFTY rate-sensitive counters.',
    },
    {
      id: 'cal-2',
      date: '2026-12-16',
      time: '19:00 IST / 08:30 EST',
      region: 'United States',
      title: 'US FOMC Rate Decision & Summary of Economic Projections',
      impact: 'High',
      category: 'Central Bank',
      note: 'Impacts US Treasury yields, NASDAQ growth equities, Gold/Silver, Bitcoin, and USD/INR.',
    },
    {
      id: 'cal-3',
      date: '2026-12-24',
      time: '15:30 IST',
      region: 'India',
      title: 'NSE NIFTY 50 & Bank NIFTY December Monthly F&O Expiry',
      impact: 'High',
      category: 'Market Expiry',
      note: 'Elevated intraday volume expected across heavyweight NSE constituents.',
    },
    {
      id: 'cal-4',
      date: '2027-01-12',
      time: '16:00 IST',
      region: 'India',
      title: 'Q3 FY27 Indian IT Earnings Window Opens (TCS / Infosys)',
      impact: 'High',
      category: 'Tech & Earnings',
      note: 'Deal pipeline commentary and US BFSI tech spend guidance.',
    },
    {
      id: 'cal-5',
      date: '2027-01-28',
      time: '21:00 UTC',
      region: 'Global',
      title: 'Global Semiconductor & AI Infrastructure Capex Summit',
      impact: 'Medium',
      category: 'Tech & Earnings',
      note: 'Hyperscaler compute budgets and silicon supply outlook.',
    },
    {
      id: 'cal-6',
      date: '2027-02-01',
      time: '11:00 IST',
      region: 'India',
      title: 'Union Budget of India FY 2027–28 Presentation',
      impact: 'High',
      category: 'GDP & Growth',
      note: 'Fiscal deficit roadmap, infrastructure capex, and capital markets taxation.',
    },
  ];
}
