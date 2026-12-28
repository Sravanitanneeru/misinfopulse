import { calculatePropagationMetrics, type PropagationMetrics } from '../ml/sectorAndSentiment.ts';

export interface LiveNewsArticle {
  title: string;
  url: string;
  publisher: string;
  publishedAt: string | null;
  provider: 'Google News' | 'Bing News';
}

export interface MultiSourceSearchResult {
  status: 'live' | 'unavailable' | 'error';
  verdict: 'REAL' | 'FAKE' | 'UNVERIFIED';
  providerLabel: string;
  summary: string;
  mainClaims: string[];
  supportingEvidence: string[];
  contradictoryEvidence: string[];
  sources: Array<{
    title: string;
    url: string;
    snippet?: string;
    publisher?: string;
    publishedAt?: string | null;
    provider?: string;
  }>;
  checkedAt: string;
  timeframeChecked: string;
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'being', 'have',
  'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may',
  'might', 'must', 'that', 'this', 'these', 'those', 'it', 'its', 'they', 'their',
  'them', 'we', 'our', 'you', 'your', 'he', 'she', 'his', 'her', 'about', 'after',
  'before', 'during', 'between', 'into', 'over', 'under', 'again', 'very', 'just',
  'more', 'most', 'some', 'many', 'much', 'any', 'all', 'also', 'only', 'than',
  'then', 'when', 'where', 'what', 'who', 'how', 'why', 'happened', 'happen',
  'yesterday', 'today', 'tomorrow', 'tonight', 'last', 'night', 'news', 'breaking',
  'reported', 'report', 'reports', 'said', 'says', 'people', 'really', 'true',
  'false', 'fake', 'real', 'check', 'ninna', 'eroju', 'monna', 'iyndhi', 'aindi',
  'jarigindhi', 'nijam', 'nijanga', 'ledhu', 'ledu', 'kadu', 'kadha', 'ante',
]);

const DEBUNK_PATTERNS = [
  /\bfact[- ]?check\b/i,
  /\bhoax\b/i,
  /\bfake news\b/i,
  /\bfake\b/i,
  /\bscam\b/i,
  /\bcon(?:s|ned|ning)?\s+readers\b/i,
  /\bfraud(?:ulent)?\b/i,
  /\bdebunk(?:ed|s)?\b/i,
  /\bmisleading\b/i,
  /\bno evidence\b/i,
  /\bfalse claim\b/i,
  /\bnot true\b/i,
  /\bbogus\b/i,
  /\bimposter\b/i,
  /\bold video\b/i,
  /\barchived video\b/i,
  /\brumou?r\b/i,
  /\bdismissed\b/i,
  /\bdenie[ds]\b/i,
  /\bfabricated\b/i,
];

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractSearchTerms(text: string): { query: string; coreTokens: string[]; wantsRecent: boolean; timeframeLabel: string } {
  const lower = text.toLowerCase();
  const wantsYesterday = /\b(yesterday|last night|ninna|monna)\b/i.test(lower);
  const wantsToday = /\b(today|this morning|tonight|just now|breaking|eroju)\b/i.test(lower);
  const wantsRecent = wantsYesterday || wantsToday;

  const words = lower
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));

  const unique: string[] = [];
  for (const w of words) {
    if (!unique.includes(w)) unique.push(w);
    if (unique.length >= 7) break;
  }

  const query = unique.length > 0 ? unique.join(' ') : text.trim().slice(0, 80);
  const timeframeLabel = wantsYesterday
    ? 'Yesterday / Last 48 hours'
    : wantsToday
      ? 'Today / Last 24 hours'
      : 'Recent news archive (last 14 days)';

  return { query, coreTokens: unique, wantsRecent, timeframeLabel };
}

function parseRssItems(xml: string, provider: 'Google News' | 'Bing News'): LiveNewsArticle[] {
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const results: LiveNewsArticle[] = [];

  for (const item of itemMatches.slice(0, 25)) {
    let title = extractTag(item, 'title');
    const url = extractTag(item, 'link');
    const pubDateRaw = extractTag(item, 'pubDate');
    let publisher = extractTag(item, 'source') || extractTag(item, 'News:Source');

    if (!publisher && title.includes(' - ') && provider === 'Google News') {
      const idx = title.lastIndexOf(' - ');
      publisher = title.slice(idx + 3).trim();
      title = title.slice(0, idx).trim();
    }

    if (!title || !url || !url.startsWith('http')) continue;

    let publishedAt: string | null = null;
    if (pubDateRaw) {
      const ms = Date.parse(pubDateRaw);
      if (Number.isFinite(ms)) {
        publishedAt = new Date(ms).toISOString();
      }
    }

    results.push({
      title: title.slice(0, 220),
      url,
      publisher: (publisher || provider).slice(0, 80),
      publishedAt,
      provider,
    });
  }

  return results;
}

async function fetchRss(
  url: string,
  provider: 'Google News' | 'Bing News'
): Promise<{ ok: boolean; items: LiveNewsArticle[] }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
    });
    if (!res.ok) return { ok: false, items: [] };
    const xml = await res.text();
    return { ok: true, items: parseRssItems(xml, provider) };
  } catch {
    return { ok: false, items: [] };
  } finally {
    clearTimeout(timeout);
  }
}

const RETROSPECTIVE_PATTERNS = [
  /\banniversary\b/i,
  /\byears? ago\b/i,
  /\bdecades? ago\b/i,
  /\bdied at \d+\b/i,
  /\bnearly didn'?t\b/i,
  /\bflashback\b/i,
  /\bthrowback\b/i,
  /\bdocumentary\b/i,
  /\bmovie\b/i,
  /\bfilm\b/i,
  /\btrailer\b/i,
  /\bepisode\b/i,
  /\bremembering\b/i,
  /\bhistory of\b/i,
  /\bmuseum\b/i,
  /\bpodcast\b/i,
  /\brevisits?\b/i,
  /\bhow .* survived\b/i,
];

function isRetrospectiveTitle(title: string, claimText: string): boolean {
  const currentYear = new Date().getFullYear();
  const yearMatches = title.match(/\b(19\d{2}|20\d{2})\b/g) || [];
  for (const y of yearMatches) {
    const num = Number(y);
    if (num < currentYear && !claimText.includes(y)) {
      return true;
    }
  }
  return RETROSPECTIVE_PATTERNS.some((re) => re.test(title));
}

function tokenOverlapScore(title: string, coreTokens: string[]): number {
  if (coreTokens.length === 0) return 0;
  const hay = title.toLowerCase();
  let hits = 0;
  for (const tok of coreTokens) {
    // Match exact token or simple singular/plural stem (e.g. "laptops" <-> "laptop")
    const stem = tok.length > 4 && tok.endsWith('s') ? tok.slice(0, -1) : tok;
    if (hay.includes(tok) || (stem.length >= 4 && hay.includes(stem))) hits += 1;
  }
  return hits / coreTokens.length;
}

function isWithinHours(isoDate: string | null, maxHours: number): boolean {
  if (!isoDate) return false;
  const ms = Date.parse(isoDate);
  if (!Number.isFinite(ms)) return false;
  const ageHours = (Date.now() - ms) / 3600000;
  return ageHours >= -6 && ageHours <= maxHours;
}

/**
 * Queries two independent live public news RSS feeds (Google News + Bing News)
 * to check whether real-world reporting confirms, debunks, or cannot confirm a claim.
 */
export async function verifyClaimViaLiveNewsFeeds(input: {
  headline: string;
  articleText: string;
}): Promise<MultiSourceSearchResult> {
  const checkedAt = new Date().toISOString();
  const combined = `${input.headline} ${input.articleText}`.trim();
  const { query, coreTokens, wantsRecent, timeframeLabel } = extractSearchTerms(combined);

  if (!query || query.length < 2) {
    return {
      status: 'unavailable',
      verdict: 'UNVERIFIED',
      providerLabel: 'Google News + Bing News',
      summary: 'Not enough specific keywords to search live news sources. Include who, what, where, and when.',
      mainClaims: [],
      supportingEvidence: [],
      contradictoryEvidence: [],
      sources: [],
      checkedAt,
      timeframeChecked: timeframeLabel,
    };
  }

  const encoded = encodeURIComponent(wantsRecent ? `${query} when:2d` : query);
  const googleUrl = `https://news.google.com/rss/search?q=${encoded}&hl=en-US&gl=US&ceid=US:en`;
  const bingUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss`;

  const [googleRes, bingRes] = await Promise.all([
    fetchRss(googleUrl, 'Google News'),
    fetchRss(bingUrl, 'Bing News'),
  ]);

  const googleArticles = googleRes.items;
  const bingArticles = bingRes.items;
  const anyReachOk = googleRes.ok || bingRes.ok;

  const allRaw = [...googleArticles, ...bingArticles];
  const seenUrls = new Set<string>();
  const deduped: LiveNewsArticle[] = [];
  for (const a of allRaw) {
    const key = a.title.toLowerCase().slice(0, 72);
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    deduped.push(a);
  }

  if (!anyReachOk) {
    return {
      status: 'error',
      verdict: 'UNVERIFIED',
      providerLabel: 'Google News + Bing News',
      summary:
        'Could not reach live Google News or Bing News feeds right now. No claim is marked REAL without source corroboration.',
      mainClaims: [input.headline || combined.slice(0, 120)],
      supportingEvidence: [],
      contradictoryEvidence: [],
      sources: [],
      checkedAt,
      timeframeChecked: timeframeLabel,
    };
  }

  if (allRaw.length === 0) {
    return {
      status: 'live',
      verdict: 'UNVERIFIED',
      providerLabel: 'Google News (0) + Bing News (0)',
      summary: `Searched live Google News and Bing News for "${query}" (${timeframeLabel}) and found 0 matching news reports. No credible source confirms this event happened.`,
      mainClaims: [input.headline || combined.slice(0, 120)],
      supportingEvidence: [],
      contradictoryEvidence: [],
      sources: [],
      checkedAt,
      timeframeChecked: timeframeLabel,
    };
  }

  const minOverlap = coreTokens.length <= 2 ? 1.0 : coreTokens.length <= 4 ? 0.6 : 0.5;
  const maxAgeHours = wantsRecent ? 60 : 24 * 14;

  const relevant = deduped
    .map((article) => ({
      article,
      overlap: tokenOverlapScore(article.title, coreTokens),
      recent: isWithinHours(article.publishedAt, maxAgeHours),
      isDebunk: DEBUNK_PATTERNS.some((re) => re.test(article.title)),
      isRetro: wantsRecent && isRetrospectiveTitle(article.title, combined),
    }))
    .filter((entry) => entry.overlap >= minOverlap && !entry.isRetro)
    .sort((a, b) => {
      if (a.recent !== b.recent) return a.recent ? -1 : 1;
      return b.overlap - a.overlap;
    });

  const freshRelevant = relevant.filter((r) => r.recent);
  const debunkHits = relevant.filter((r) => r.isDebunk && (!wantsRecent || r.recent));
  const supportingHits = (wantsRecent ? freshRelevant : relevant).filter((r) => !r.isDebunk);

  const distinctPublishers = new Set(supportingHits.map((h) => h.article.publisher.toLowerCase()));
  const distinctProviders = new Set(supportingHits.map((h) => h.article.provider));
  const isTooGeneric = coreTokens.length <= 2;

  let verdict: 'REAL' | 'FAKE' | 'UNVERIFIED' = 'UNVERIFIED';
  let summary = '';

  if (debunkHits.length > 0 && debunkHits.length >= supportingHits.length) {
    verdict = 'FAKE';
    summary = `Live cross-check across Google News and Bing News found ${debunkHits.length} fact-check or debunk headline(s) contradicting or questioning this claim.`;
  } else if (isTooGeneric && supportingHits.length > 0) {
    verdict = 'UNVERIFIED';
    summary = `This claim is too broad to verify automatically (add location, airline, person, or event name). Related headlines were found on Google News/Bing News (${timeframeLabel}), so review them below before trusting the claim.`;
  } else if (supportingHits.length >= 2 && (distinctPublishers.size >= 2 || distinctProviders.size >= 2)) {
    verdict = 'REAL';
    summary = `Confirmed by ${supportingHits.length} matching reports across ${distinctPublishers.size} publisher(s) on Google News and Bing News within the checked timeframe (${timeframeLabel}). Review the linked articles to confirm exact details.`;
  } else if (supportingHits.length === 1) {
    verdict = 'UNVERIFIED';
    summary = `Only 1 partial matching article was found (${supportingHits[0].article.publisher}). Independent multi-source confirmation is needed before marking this REAL.`;
  } else if (wantsRecent) {
    verdict = 'UNVERIFIED';
    summary = `No recent breaking news reports confirm this claim within ${timeframeLabel} on Google News or Bing News. Without credible live reporting, this claim cannot be marked REAL.`;
  } else {
    verdict = 'UNVERIFIED';
    summary = `Searched Google News and Bing News for "${query}" and found no reliable recent news reports confirming this claim. Sources do not verify that this event occurred.`;
  }

  const formatBullet = (a: LiveNewsArticle) => {
    const datePart = a.publishedAt
      ? new Date(a.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'Date unavailable';
    return `[${a.provider} · ${a.publisher} · ${datePart}] ${a.title}`;
  };

  const displaySources = (relevant.length > 0 ? relevant : deduped.slice(0, 4).map((article) => ({ article })))
    .slice(0, 6)
    .map((entry) => ({
      title: entry.article.title,
      url: entry.article.url,
      publisher: entry.article.publisher,
      publishedAt: entry.article.publishedAt,
      provider: entry.article.provider,
      snippet: entry.article.publishedAt
        ? `${entry.article.provider} · ${entry.article.publisher} · ${new Date(entry.article.publishedAt).toLocaleDateString()}`
        : `${entry.article.provider} · ${entry.article.publisher}`,
    }));

  return {
    status: 'live',
    verdict,
    providerLabel: `Google News (${googleArticles.length}) + Bing News (${bingArticles.length})`,
    summary,
    mainClaims: [input.headline || combined.slice(0, 140)],
    supportingEvidence: supportingHits.slice(0, 4).map((h) => formatBullet(h.article)),
    contradictoryEvidence: debunkHits.slice(0, 4).map((h) => formatBullet(h.article)),
    sources: displaySources,
    checkedAt,
    timeframeChecked: timeframeLabel,
  };
}

export type SocialVerifyPlatform = 'Instagram' | 'Facebook' | 'X' | 'YouTube';

export interface PublicSocialWebArticle {
  id: string;
  title: string;
  url: string;
  publisher: string;
  publishedAt: string | null;
  provider: 'Google News' | 'Bing News' | 'Fact-Check Feed';
  matchType: 'fact-check' | 'platform-report' | 'related-coverage';
  isDebunk: boolean;
}

export interface LiveSocialVerificationResponse {
  platform: SocialVerifyPlatform;
  query: string;
  status: 'live' | 'error';
  verdict: 'CORROBORATED' | 'DEBUNK FOUND' | 'UNVERIFIED';
  providerLabel: string;
  summary: string;
  disclaimer: string;
  checkedAt: string;
  counts: {
    total: number;
    platformMentions: number;
    factChecks: number;
    debunkAlerts: number;
    corroborating: number;
  };
  articles: PublicSocialWebArticle[];
  propagation: PropagationMetrics;
}

const PLATFORM_URL_PATTERNS: Record<SocialVerifyPlatform, RegExp> = {
  Instagram: /(instagram\.com|\binstagram\b|\big reel|\binsta\b)/i,
  Facebook: /(facebook\.com|fb\.watch|\bfacebook\b|\bmeta\b)/i,
  X: /(x\.com|twitter\.com|\btwitter\b|\bx post\b|\btweet\b|\bon x\b)/i,
  YouTube: /(youtube\.com|youtu\.be|\byoutube\b|\byt video|\byoutube shorts)/i,
};

function sanitizeHttpUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Live public web & fact-check verification for a claim or keyword across
 * Instagram, Facebook, or X using real-time Google News RSS and Bing News RSS.
 * Never fabricates private post metrics (likes/views/comments).
 */
export async function searchPublicSocialWebCoverage(
  platform: SocialVerifyPlatform,
  rawQuery: string
): Promise<LiveSocialVerificationResponse> {
  const checkedAt = new Date().toISOString();
  const query = rawQuery.trim();
  const { coreTokens } = extractSearchTerms(query);

  const platformKeyword =
    platform === 'X'
      ? '(Twitter OR "X post" OR site:x.com)'
      : platform === 'Instagram'
        ? '(Instagram OR site:instagram.com)'
        : platform === 'YouTube'
          ? '(YouTube OR site:youtube.com)'
          : '(Facebook OR site:facebook.com)';

  const bingPlatformTerm = platform === 'X' ? 'Twitter X' : platform;
  const searchBase = coreTokens.length > 0 ? coreTokens.slice(0, 6).join(' ') : query;

  const googlePlatformUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
    `${platformKeyword} ${searchBase}`
  )}&hl=en-US&gl=US&ceid=US:en`;
  const bingPlatformUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(
    `${bingPlatformTerm} ${searchBase}`
  )}&format=rss`;
  const googleFactCheckUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
    `${searchBase} ("fact check" OR hoax OR debunked OR fake)`
  )}&hl=en-US&gl=US&ceid=US:en`;

  const [googleRes, bingRes, factCheckRes] = await Promise.all([
    fetchRss(googlePlatformUrl, 'Google News'),
    fetchRss(bingPlatformUrl, 'Bing News'),
    fetchRss(googleFactCheckUrl, 'Google News'),
  ]);

  const anyReachOk = googleRes.ok || bingRes.ok || factCheckRes.ok;
  if (!anyReachOk) {
    return {
      platform,
      query,
      status: 'error',
      verdict: 'UNVERIFIED',
      providerLabel: 'Google News + Bing News + Fact-Check Feed',
      summary:
        'Could not reach live public news or fact-check feeds right now. Please try again shortly.',
      disclaimer:
        'Official Meta/X private post APIs require server tokens. This view checks real-time public web news & fact-check coverage only.',
      checkedAt,
      counts: {
        total: 0,
        platformMentions: 0,
        factChecks: 0,
        debunkAlerts: 0,
        corroborating: 0,
      },
      articles: [],
      propagation: calculatePropagationMetrics([]),
    };
  }

  const combinedRaw: Array<{
    article: LiveNewsArticle;
    provider: 'Google News' | 'Bing News' | 'Fact-Check Feed';
    fromFactCheckQuery: boolean;
  }> = [
    ...googleRes.items.map((article) => ({
      article,
      provider: 'Google News' as const,
      fromFactCheckQuery: false,
    })),
    ...bingRes.items.map((article) => ({
      article,
      provider: 'Bing News' as const,
      fromFactCheckQuery: false,
    })),
    ...factCheckRes.items.map((article) => ({
      article,
      provider: 'Fact-Check Feed' as const,
      fromFactCheckQuery: true,
    })),
  ];

  const seenTitles = new Set<string>();
  const platformRegex = PLATFORM_URL_PATTERNS[platform];
  const minOverlap = coreTokens.length === 0 ? 0 : coreTokens.length <= 2 ? 0.5 : 0.4;

  const ranked = combinedRaw
    .map((entry, idx) => {
      const safeUrl = sanitizeHttpUrl(entry.article.url);
      if (!safeUrl) return null;
      const key = entry.article.title.toLowerCase().slice(0, 72);
      if (seenTitles.has(key)) return null;
      seenTitles.add(key);

      const haystack = `${entry.article.title} ${entry.article.publisher} ${safeUrl}`;
      const overlap =
        coreTokens.length > 0 ? tokenOverlapScore(entry.article.title, coreTokens) : 1;
      const mentionsPlatform = platformRegex.test(haystack);
      const isDebunk = DEBUNK_PATTERNS.some((re) => re.test(entry.article.title));
      const isFactCheck = isDebunk || entry.fromFactCheckQuery;

      // Require meaningful overlap with the user's query (or debunk + partial match)
      if (coreTokens.length > 0 && overlap < minOverlap) return null;

      const matchType: PublicSocialWebArticle['matchType'] = isFactCheck
        ? 'fact-check'
        : mentionsPlatform
          ? 'platform-report'
          : 'related-coverage';

      const publishedMs = entry.article.publishedAt ? Date.parse(entry.article.publishedAt) : 0;

      return {
        item: {
          id: `${platform.toLowerCase()}-web-${idx}-${Buffer.from(key).toString('hex').slice(0, 8)}`,
          title: entry.article.title,
          url: safeUrl,
          publisher: entry.article.publisher,
          publishedAt: entry.article.publishedAt,
          provider: entry.provider,
          matchType,
          isDebunk,
        } satisfies PublicSocialWebArticle,
        score: (isDebunk ? 2 : 0) + (mentionsPlatform ? 1.5 : 0) + overlap * 2,
        publishedMs: Number.isFinite(publishedMs) ? publishedMs : 0,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    .sort((a, b) => {
      if (Math.abs(b.score - a.score) > 0.25) return b.score - a.score;
      return b.publishedMs - a.publishedMs;
    })
    .slice(0, 18)
    .map((entry) => entry.item);

  const platformMentions = ranked.filter((a) => a.matchType === 'platform-report').length;
  const factChecks = ranked.filter((a) => a.matchType === 'fact-check').length;
  const debunkAlerts = ranked.filter((a) => a.isDebunk).length;
  const corroborating = ranked.filter((a) => !a.isDebunk).length;
  const distinctPublishers = new Set(ranked.map((a) => a.publisher.toLowerCase()));

  let verdict: LiveSocialVerificationResponse['verdict'] = 'UNVERIFIED';
  let summary = '';

  if (ranked.length === 0) {
    verdict = 'UNVERIFIED';
    summary = `Live public check found 0 matching news or fact-check reports linking "${query}" with ${platform}. Without independent reporting, this claim cannot be verified as real.`;
  } else if (debunkAlerts > 0 && debunkAlerts >= corroborating) {
    verdict = 'DEBUNK FOUND';
    summary = `Live check flagged ${debunkAlerts} debunk or fact-check warning(s) regarding "${query}" across ${platform}-related public web coverage. Verify carefully before sharing.`;
  } else if (corroborating >= 2 && distinctPublishers.size >= 2) {
    verdict = 'CORROBORATED';
    summary = `Found ${corroborating} live public report(s) across ${distinctPublishers.size} publisher(s) covering "${query}" in connection with ${platform}${debunkAlerts > 0 ? ` (${debunkAlerts} debunk/fact-check notice(s) also found — review both sides below)` : ''}.`;
  } else {
    verdict = 'UNVERIFIED';
    summary = `Only ${ranked.length} partial public report(s) matched "${query}" on ${platform}-related web feeds. Independent multi-source confirmation is still insufficient.`;
  }

  const timestampedObservations = ranked
    .filter((a): a is PublicSocialWebArticle & { publishedAt: string } => Boolean(a.publishedAt))
    .map((a) => ({
      timestamp: a.publishedAt,
      platform,
      engagements: 1,
    }));

  const propagation = calculatePropagationMetrics(timestampedObservations);

  return {
    platform,
    query,
    status: 'live',
    verdict,
    providerLabel: `Google News (${googleRes.items.length}) · Bing News (${bingRes.items.length}) · Fact-Check (${factCheckRes.items.length})`,
    summary,
    disclaimer:
      'Live public news & fact-check verification active. Official private Instagram/Facebook/X post feeds, likes, and view counts require authorized Meta/X API tokens and are never fabricated.',
    checkedAt,
    counts: {
      total: ranked.length,
      platformMentions,
      factChecks,
      debunkAlerts,
      corroborating,
    },
    articles: ranked,
    propagation,
  };
}

export interface SourceComparisonRow {
  source: string;
  category:
    | 'Official Govt'
    | 'Google News'
    | 'Global Index'
    | 'Fact-Check'
    | 'News Websites'
    | 'User / Corpus';
  status:
    | 'Confirmed'
    | 'Debunked'
    | 'Partial match'
    | 'No confirmation found'
    | 'No matching report'
    | 'Unavailable';
  result: string;
  matchCount: number;
  sampleTitle?: string;
  sampleUrl?: string;
  publishedAt?: string | null;
}

async function fetchGdeltArticles(query: string): Promise<{ ok: boolean; items: LiveNewsArticle[] }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(
      query
    )}&mode=artlist&format=json&maxrecords=8&sort=datedesc`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MisinfoPulseVerifier/1.0 (+news-verification)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return { ok: false, items: [] };
    const json = (await res.json()) as {
      articles?: Array<{
        title?: string;
        url?: string;
        domain?: string;
        seendate?: string;
      }>;
    };
    const items: LiveNewsArticle[] = [];
    for (const art of json.articles || []) {
      const safeUrl = art.url ? sanitizeHttpUrl(art.url) : null;
      if (!safeUrl || !art.title) continue;
      let publishedAt: string | null = null;
      if (art.seendate && /^\d{8}T\d{6}Z$/.test(art.seendate)) {
        const s = art.seendate;
        publishedAt = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}Z`;
      }
      items.push({
        title: art.title.slice(0, 200),
        url: safeUrl,
        publisher: (art.domain || 'GDELT Source').slice(0, 80),
        publishedAt,
        provider: 'Google News',
      });
    }
    return { ok: true, items };
  } catch {
    return { ok: false, items: [] };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Queries 5 independent external sources in parallel (PIB Official Govt,
 * Google News, GDELT 2.0 DOC API, Fact-Check websites, and Bing News websites)
 * and builds a transparent Source Comparison Matrix.
 */
export async function compareClaimAcrossSources(input: {
  headline: string;
  articleText: string;
}): Promise<{
  rows: SourceComparisonRow[];
  hasFactCheckDebunk: boolean;
  debunkPublisher: string | null;
  confirmedSourceCount: number;
  summaryText: string;
  extraSources: Array<{
    title: string;
    url: string;
    publisher: string;
    publishedAt: string | null;
    provider: string;
    snippet: string;
  }>;
}> {
  const combined = `${input.headline} ${input.articleText}`.trim();
  const { coreTokens } = extractSearchTerms(combined);
  // Filter generic filler like "government", "announces", "every" when scoping tight queries
  const queryTerms = coreTokens.filter((t) => !['government', 'govt', 'announces', 'announced', 'every'].includes(t));
  const focusedQuery = (queryTerms.length >= 2 ? queryTerms : coreTokens).slice(0, 5).join(' ') || combined.slice(0, 60);
  const broadQuery = coreTokens.slice(0, 6).join(' ') || combined.slice(0, 80);

  const pibUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
    `(site:pib.gov.in OR site:factcheck.pib.gov.in) ${focusedQuery}`
  )}&hl=en-IN&gl=IN&ceid=IN:en`;
  const googleUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
    broadQuery
  )}&hl=en-IN&gl=IN&ceid=IN:en`;
  const factCheckUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
    `(site:altnews.in OR site:boomlive.in OR site:factcrescendo.com OR site:snopes.com OR site:politifact.com OR site:vishvasnews.com OR site:factcheck.afp.com) ${focusedQuery}`
  )}&hl=en-IN&gl=IN&ceid=IN:en`;
  const bingUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(broadQuery)}&format=rss`;

  const fetchRssWithRetry = async (url: string, provider: 'Google News' | 'Bing News') => {
    const first = await fetchRss(url, provider);
    if (first.ok) return first;
    await new Promise((r) => setTimeout(r, 250));
    return fetchRss(url, provider);
  };

  const [pibRes, googleRes, gdeltRes, factCheckRes, bingRes] = await Promise.all([
    fetchRssWithRetry(pibUrl, 'Google News'),
    fetchRssWithRetry(googleUrl, 'Google News'),
    fetchGdeltArticles(focusedQuery),
    fetchRssWithRetry(factCheckUrl, 'Google News'),
    fetchRssWithRetry(bingUrl, 'Bing News'),
  ]);

  const matchTokens = queryTerms.length >= 2 ? queryTerms : coreTokens;
  const filterRelevant = (items: LiveNewsArticle[], minScore: number) =>
    items.filter((a) => {
      if (matchTokens.length === 0) return true;
      return tokenOverlapScore(a.title, matchTokens) >= minScore;
    });

  const pibHits = filterRelevant(pibRes.items, 0.5);
  const googleHits = filterRelevant(googleRes.items, 0.55);
  const gdeltHits = filterRelevant(gdeltRes.items, 0.5);
  const factHits = filterRelevant(factCheckRes.items, 0.45);
  const bingHits = filterRelevant(bingRes.items, 0.55);

  const isDebunkItem = (a: LiveNewsArticle) => DEBUNK_PATTERNS.some((re) => re.test(a.title));

  const pibDebunks = pibHits.filter(isDebunkItem);
  const pibConfirms = pibHits.filter((a) => !isDebunkItem(a));

  const factDebunks = factHits.filter(isDebunkItem);
  const googleDebunks = googleHits.filter(isDebunkItem);
  const googleConfirms = googleHits.filter((a) => !isDebunkItem(a));
  const bingDebunks = bingHits.filter(isDebunkItem);
  const bingConfirms = bingHits.filter((a) => !isDebunkItem(a));
  const gdeltConfirms = gdeltHits.filter((a) => !isDebunkItem(a));

  const rows: SourceComparisonRow[] = [];

  // 1. PIB (Official Government Source)
  if (!pibRes.ok) {
    rows.push({
      source: 'PIB (Official Govt)',
      category: 'Official Govt',
      status: 'Unavailable',
      result: 'Official feed temporarily unreachable',
      matchCount: 0,
    });
  } else if (pibDebunks.length > 0) {
    rows.push({
      source: 'PIB (Official Govt)',
      category: 'Official Govt',
      status: 'Debunked',
      result: 'PIB Fact Check flagged similar claim',
      matchCount: pibDebunks.length,
      sampleTitle: pibDebunks[0].title,
      sampleUrl: pibDebunks[0].url,
      publishedAt: pibDebunks[0].publishedAt,
    });
  } else if (pibConfirms.length > 0) {
    rows.push({
      source: 'PIB (Official Govt)',
      category: 'Official Govt',
      status: 'Confirmed',
      result: `${pibConfirms.length} official press release(s) found`,
      matchCount: pibConfirms.length,
      sampleTitle: pibConfirms[0].title,
      sampleUrl: pibConfirms[0].url,
      publishedAt: pibConfirms[0].publishedAt,
    });
  } else {
    rows.push({
      source: 'PIB (Official Govt)',
      category: 'Official Govt',
      status: 'No confirmation found',
      result: 'No confirmation found',
      matchCount: 0,
    });
  }

  // 2. Fact-Check Websites (Alt News, BoomLive, Snopes, PolitiFact, Fact Crescendo, etc.)
  const allDebunks = [...factDebunks, ...googleDebunks, ...bingDebunks];
  if (!factCheckRes.ok && allDebunks.length === 0) {
    rows.push({
      source: 'Fact-Check Websites',
      category: 'Fact-Check',
      status: 'Unavailable',
      result: 'Fact-check feed temporarily unreachable',
      matchCount: 0,
    });
  } else if (factDebunks.length > 0 || (factHits.length > 0 && isDebunkItem(factHits[0]))) {
    const top = factDebunks[0] || factHits[0];
    rows.push({
      source: 'Fact-Check Websites',
      category: 'Fact-Check',
      status: 'Debunked',
      result: `Similar claim debunked (${top.publisher})`,
      matchCount: Math.max(1, factDebunks.length),
      sampleTitle: top.title,
      sampleUrl: top.url,
      publishedAt: top.publishedAt,
    });
  } else if (factHits.length > 0) {
    rows.push({
      source: 'Fact-Check Websites',
      category: 'Fact-Check',
      status: 'Partial match',
      result: `${factHits.length} fact-check article(s) reference this topic`,
      matchCount: factHits.length,
      sampleTitle: factHits[0].title,
      sampleUrl: factHits[0].url,
      publishedAt: factHits[0].publishedAt,
    });
  } else {
    rows.push({
      source: 'Fact-Check Websites',
      category: 'Fact-Check',
      status: 'No matching report',
      result: 'No debunk article matched directly',
      matchCount: 0,
    });
  }

  // 3. Google News
  if (!googleRes.ok) {
    rows.push({
      source: 'Google News',
      category: 'Google News',
      status: 'Unavailable',
      result: 'Google News feed unreachable',
      matchCount: 0,
    });
  } else if (googleDebunks.length > 0 && googleDebunks.length >= googleConfirms.length) {
    rows.push({
      source: 'Google News',
      category: 'Google News',
      status: 'Debunked',
      result: `${googleDebunks.length} report(s) flag claim as scam/fake`,
      matchCount: googleDebunks.length,
      sampleTitle: googleDebunks[0].title,
      sampleUrl: googleDebunks[0].url,
      publishedAt: googleDebunks[0].publishedAt,
    });
  } else if (googleConfirms.length >= 2) {
    rows.push({
      source: 'Google News',
      category: 'Google News',
      status: 'Confirmed',
      result: `${googleConfirms.length} matching news reports`,
      matchCount: googleConfirms.length,
      sampleTitle: googleConfirms[0].title,
      sampleUrl: googleConfirms[0].url,
      publishedAt: googleConfirms[0].publishedAt,
    });
  } else if (googleConfirms.length === 1) {
    rows.push({
      source: 'Google News',
      category: 'Google News',
      status: 'Partial match',
      result: `1 partial report (${googleConfirms[0].publisher})`,
      matchCount: 1,
      sampleTitle: googleConfirms[0].title,
      sampleUrl: googleConfirms[0].url,
      publishedAt: googleConfirms[0].publishedAt,
    });
  } else {
    rows.push({
      source: 'Google News',
      category: 'Google News',
      status: 'No matching report',
      result: 'No matching report',
      matchCount: 0,
    });
  }

  // 4. News Websites (Bing News Index)
  if (!bingRes.ok) {
    rows.push({
      source: 'News Websites (Bing)',
      category: 'News Websites',
      status: 'Unavailable',
      result: 'News index temporarily unreachable',
      matchCount: 0,
    });
  } else if (bingDebunks.length > 0 && bingDebunks.length >= bingConfirms.length) {
    rows.push({
      source: 'News Websites (Bing)',
      category: 'News Websites',
      status: 'Debunked',
      result: `${bingDebunks.length} report(s) refute or warn about claim`,
      matchCount: bingDebunks.length,
      sampleTitle: bingDebunks[0].title,
      sampleUrl: bingDebunks[0].url,
      publishedAt: bingDebunks[0].publishedAt,
    });
  } else if (bingConfirms.length >= 2) {
    rows.push({
      source: 'News Websites (Bing)',
      category: 'News Websites',
      status: 'Confirmed',
      result: `${bingConfirms.length} matching website reports`,
      matchCount: bingConfirms.length,
      sampleTitle: bingConfirms[0].title,
      sampleUrl: bingConfirms[0].url,
      publishedAt: bingConfirms[0].publishedAt,
    });
  } else if (bingConfirms.length === 1) {
    rows.push({
      source: 'News Websites (Bing)',
      category: 'News Websites',
      status: 'Partial match',
      result: `1 partial report (${bingConfirms[0].publisher})`,
      matchCount: 1,
      sampleTitle: bingConfirms[0].title,
      sampleUrl: bingConfirms[0].url,
      publishedAt: bingConfirms[0].publishedAt,
    });
  } else {
    rows.push({
      source: 'News Websites (Bing)',
      category: 'News Websites',
      status: 'No matching report',
      result: 'No matching report',
      matchCount: 0,
    });
  }

  // 5. GDELT 2.0 Global News API
  if (!gdeltRes.ok) {
    rows.push({
      source: 'GDELT Global API',
      category: 'Global Index',
      status: 'Unavailable',
      result: 'GDELT API timed out / rate-limited right now',
      matchCount: 0,
    });
  } else if (gdeltConfirms.length >= 2) {
    rows.push({
      source: 'GDELT Global API',
      category: 'Global Index',
      status: 'Confirmed',
      result: `${gdeltConfirms.length} indexed global articles`,
      matchCount: gdeltConfirms.length,
      sampleTitle: gdeltConfirms[0].title,
      sampleUrl: gdeltConfirms[0].url,
      publishedAt: gdeltConfirms[0].publishedAt,
    });
  } else if (gdeltConfirms.length === 1) {
    rows.push({
      source: 'GDELT Global API',
      category: 'Global Index',
      status: 'Partial match',
      result: '1 global indexed mention',
      matchCount: 1,
      sampleTitle: gdeltConfirms[0].title,
      sampleUrl: gdeltConfirms[0].url,
      publishedAt: gdeltConfirms[0].publishedAt,
    });
  } else {
    rows.push({
      source: 'GDELT Global API',
      category: 'Global Index',
      status: 'No matching report',
      result: 'No matching report',
      matchCount: 0,
    });
  }

  const primaryDebunk = pibDebunks[0] || factDebunks[0] || googleDebunks[0] || bingDebunks[0] || null;
  const confirmedSourceCount = rows.filter((r) => r.status === 'Confirmed').length;

  let summaryText = '';
  if (primaryDebunk) {
    summaryText = `Similar claim debunked or flagged as a scam/hoax by ${primaryDebunk.publisher}.`;
    if (pibConfirms.length === 0) {
      summaryText += ' No official confirmation found on PIB.';
    }
  } else if (confirmedSourceCount >= 2) {
    summaryText = `Corroborated across ${confirmedSourceCount} independent live source groups.`;
  } else if (pibConfirms.length === 0) {
    summaryText = 'No official confirmation found on PIB or sufficient matching reports across checked news websites.';
  } else {
    summaryText = 'Limited partial coverage found; verify original publisher details carefully.';
  }

  const extraSources = [...pibDebunks, ...factDebunks, ...pibConfirms, ...googleConfirms.slice(0, 2), ...bingConfirms.slice(0, 2), ...gdeltConfirms.slice(0, 2)]
    .slice(0, 6)
    .map((a) => ({
      title: a.title,
      url: a.url,
      publisher: a.publisher,
      publishedAt: a.publishedAt,
      provider: a.provider,
      snippet: a.publishedAt
        ? `${a.publisher} · ${new Date(a.publishedAt).toLocaleDateString()}`
        : a.publisher,
    }));

  return {
    rows,
    hasFactCheckDebunk: Boolean(primaryDebunk),
    debunkPublisher: primaryDebunk?.publisher || null,
    confirmedSourceCount,
    summaryText,
    extraSources,
  };
}


