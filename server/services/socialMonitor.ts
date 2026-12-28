import { calculatePropagationMetrics, type PropagationMetrics } from '../ml/sectorAndSentiment.ts';

export type SocialPlatform = 'Instagram' | 'Facebook' | 'X' | 'YouTube';

export interface SocialPost {
  id: string;
  platform: SocialPlatform;
  authorHandle: string;
  text: string;
  publishedAt: string;
  views: number | null;
  likes: number;
  comments: number;
  shares: number;
  hashtags: string[];
  url: string;
}

export interface PlatformSearchResponse {
  platform: SocialPlatform;
  query: string;
  mode: 'live' | 'demo' | 'unconfigured' | 'error';
  message: string;
  posts: SocialPost[];
  metrics: {
    matchingPosts: number;
    totalViews: number | null;
    totalLikes: number;
    totalComments: number;
    totalShares: number;
    topHashtags: Array<{ tag: string; count: number }>;
  };
  propagation: PropagationMetrics;
}

export interface PlatformComparisonEntry {
  platform: SocialPlatform;
  label: string;
  unit: 'posts' | 'videos';
  count: number;
  engagements: number;
  sharePct: number;
  mode: 'live' | 'demo' | 'unconfigured';
}

export interface CrossPlatformComparisonResponse {
  query: string;
  mode: 'live' | 'demo' | 'mixed';
  windowLabel: string;
  topPlatform: SocialPlatform | null;
  topAnswer: string;
  totalVolume: number;
  platforms: PlatformComparisonEntry[];
  note: string;
}

export interface IntegrationStatus {
  svmEngine: { configured: boolean; label: string; detail: string };
  geminiSearch: { configured: boolean; label: string; detail: string };
  xApi: { configured: boolean; label: string; detail: string };
  instagramApi: { configured: boolean; label: string; detail: string };
  facebookApi: { configured: boolean; label: string; detail: string };
  youtubeApi: { configured: boolean; label: string; detail: string };
}

function extractHashtags(text: string, extraTags?: string[]): string[] {
  const seen = new Set<string>();
  const matches = text.match(/#[a-zA-Z0-9_]+/g) || [];
  for (const m of matches) seen.add(m.toLowerCase());
  for (const t of extraTags || []) {
    if (t && t.trim()) seen.add(`#${t.trim().replace(/^#/, '').toLowerCase()}`);
  }
  return Array.from(seen).slice(0, 6);
}

export function getIntegrationStatus(): IntegrationStatus {
  const geminiKey = process.env.GEMINI_API_KEY;
  const xToken = process.env.X_BEARER_TOKEN;
  const igToken = process.env.INSTAGRAM_ACCESS_TOKEN || process.env.META_GRAPH_ACCESS_TOKEN;
  const fbToken = process.env.FACEBOOK_ACCESS_TOKEN || process.env.META_PAGE_ACCESS_TOKEN;
  const ytKey = process.env.YOUTUBE_API_KEY;

  return {
    svmEngine: {
      configured: true,
      label: 'Active',
      detail: 'Local TF-IDF + SVM + Logistic Regression + Random Forest trained on startup.',
    },
    geminiSearch: {
      configured: Boolean(geminiKey && geminiKey.trim() !== '' && geminiKey !== 'MY_GEMINI_API_KEY'),
      label:
        geminiKey && geminiKey.trim() !== '' && geminiKey !== 'MY_GEMINI_API_KEY'
          ? 'Connected'
          : 'Not Configured',
      detail: 'Server-side Google Search grounding for live news and fact-check evidence.',
    },
    xApi: {
      configured: Boolean(xToken && xToken.trim() !== ''),
      label: xToken && xToken.trim() !== '' ? 'Connected' : 'Not Configured',
      detail: 'Official X API v2 Recent Search (requires X_BEARER_TOKEN in server env).',
    },
    instagramApi: {
      configured: Boolean(igToken && igToken.trim() !== ''),
      label: igToken && igToken.trim() !== '' ? 'Connected' : 'Not Configured',
      detail:
        'Official Meta Instagram Graph API (requires INSTAGRAM_ACCESS_TOKEN for approved public endpoints).',
    },
    facebookApi: {
      configured: Boolean(fbToken && fbToken.trim() !== ''),
      label: fbToken && fbToken.trim() !== '' ? 'Connected' : 'Not Configured',
      detail:
        'Official Meta Facebook Graph API (requires FACEBOOK_ACCESS_TOKEN for authorized public pages).',
    },
    youtubeApi: {
      configured: Boolean(ytKey && ytKey.trim() !== ''),
      label: ytKey && ytKey.trim() !== '' ? 'Connected' : 'Not Configured',
      detail: 'Official YouTube Data API v3 Search & Video Statistics (requires YOUTUBE_API_KEY).',
    },
  };
}

function summarizePosts(posts: SocialPost[]) {
  const hasViews = posts.some((p) => typeof p.views === 'number');
  const tagCounts = new Map<string, number>();
  for (const p of posts) {
    for (const h of p.hashtags) {
      tagCounts.set(h, (tagCounts.get(h) || 0) + 1);
    }
  }
  const topHashtags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([tag, count]) => ({ tag, count }));

  return {
    matchingPosts: posts.length,
    totalViews: hasViews ? posts.reduce((s, p) => s + (p.views || 0), 0) : null,
    totalLikes: posts.reduce((s, p) => s + p.likes, 0),
    totalComments: posts.reduce((s, p) => s + p.comments, 0),
    totalShares: posts.reduce((s, p) => s + p.shares, 0),
    topHashtags,
  };
}

function buildDemoPosts(platform: SocialPlatform, query: string): SocialPost[] {
  const topic = query.trim() || 'viral government claim';
  const slugTag = `#${topic.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'viralnews'}`;
  const now = Date.now();
  const hour = 3600000;

  return [
    {
      id: `demo-${platform.toLowerCase()}-1`,
      platform,
      authorHandle: platform === 'YouTube' ? 'Demo News Desk Channel' : `@demo_news_digest`,
      text: `[DEMO] Summary reviewing claims about "${topic}". Waiting on official confirmation before sharing ${slugTag} #factcheck`,
      publishedAt: new Date(now - 14 * hour).toISOString(),
      views: platform === 'YouTube' ? 42800 : platform === 'X' ? 14200 : 9800,
      likes: platform === 'YouTube' ? 1920 : 412,
      comments: platform === 'YouTube' ? 310 : 68,
      shares: platform === 'Facebook' ? 540 : 134,
      hashtags: [slugTag, '#factcheck', '#verifyfirst'],
      url: '#demo-mode',
    },
    {
      id: `demo-${platform.toLowerCase()}-2`,
      platform,
      authorHandle: platform === 'YouTube' ? 'Demo Public Explainer' : `@demo_public_forum`,
      text: `[DEMO] Is this viral report on "${topic}" real? Looking for official press release or primary evidence ${slugTag} #breaking`,
      publishedAt: new Date(now - 9 * hour).toISOString(),
      views: platform === 'YouTube' ? 68400 : platform === 'X' ? 21600 : 15400,
      likes: platform === 'YouTube' ? 2840 : 690,
      comments: platform === 'YouTube' ? 495 : 142,
      shares: platform === 'Facebook' ? 910 : 210,
      hashtags: [slugTag, '#breaking', '#newsupdate'],
      url: '#demo-mode',
    },
    {
      id: `demo-${platform.toLowerCase()}-3`,
      platform,
      authorHandle: platform === 'YouTube' ? 'Demo Fact-Check Watch' : `@demo_media_watch`,
      text: `[DEMO] Fact-checkers flagged misleading claims tied to "${topic}" urging readers to cross-check PIB and independent sources #hoaxalert #factcheck`,
      publishedAt: new Date(now - 4 * hour).toISOString(),
      views: platform === 'YouTube' ? 94200 : platform === 'X' ? 38900 : 27500,
      likes: platform === 'YouTube' ? 4120 : 1280,
      comments: platform === 'YouTube' ? 612 : 215,
      shares: platform === 'Facebook' ? 1680 : 540,
      hashtags: ['#hoaxalert', '#factcheck', slugTag],
      url: '#demo-mode',
    },
    {
      id: `demo-${platform.toLowerCase()}-4`,
      platform,
      authorHandle: platform === 'YouTube' ? 'Demo Campus Debate' : `@demo_community_note`,
      text: `[DEMO] Follow-up discussion about "${topic}" showing mixed public reactions and requests for verified dates ${slugTag}`,
      publishedAt: new Date(now - 1 * hour).toISOString(),
      views: platform === 'YouTube' ? 28100 : platform === 'X' ? 12400 : 8100,
      likes: platform === 'YouTube' ? 960 : 340,
      comments: platform === 'YouTube' ? 148 : 59,
      shares: platform === 'Facebook' ? 320 : 88,
      hashtags: [slugTag, '#publicreaction'],
      url: '#demo-mode',
    },
  ];
}

export async function searchSocialPlatform(
  platform: SocialPlatform,
  query: string,
  allowDemo: boolean
): Promise<PlatformSearchResponse> {
  const cleanQuery = query.trim();

  // Official X API v2 live path when X_BEARER_TOKEN is configured
  if (platform === 'X') {
    const bearer = process.env.X_BEARER_TOKEN?.trim();
    if (bearer) {
      try {
        const endpoint = new URL('https://api.twitter.com/2/tweets/search/recent');
        endpoint.searchParams.set('query', `${cleanQuery} -is:retweet lang:en`);
        endpoint.searchParams.set('max_results', '15');
        endpoint.searchParams.set('tweet.fields', 'created_at,public_metrics,author_id,entities');
        const res = await fetch(endpoint.toString(), {
          headers: { Authorization: `Bearer ${bearer}` },
        });
        if (!res.ok) throw new Error(`X API returned HTTP ${res.status}`);

        const json = (await res.json()) as {
          data?: Array<{
            id: string;
            text: string;
            created_at?: string;
            entities?: { hashtags?: Array<{ tag?: string }> };
            public_metrics?: {
              impression_count?: number;
              like_count?: number;
              reply_count?: number;
              retweet_count?: number;
              quote_count?: number;
            };
          }>;
        };
        const posts: SocialPost[] = (json.data || []).map((t) => ({
          id: t.id,
          platform: 'X',
          authorHandle: 'public_x_account',
          text: t.text,
          publishedAt: t.created_at || new Date().toISOString(),
          views:
            typeof t.public_metrics?.impression_count === 'number'
              ? t.public_metrics.impression_count
              : null,
          likes: t.public_metrics?.like_count || 0,
          comments: t.public_metrics?.reply_count || 0,
          shares: (t.public_metrics?.retweet_count || 0) + (t.public_metrics?.quote_count || 0),
          hashtags: extractHashtags(
            t.text,
            (t.entities?.hashtags || []).map((h) => h.tag || '')
          ),
          url: `https://x.com/i/web/status/${t.id}`,
        }));

        return {
          platform,
          query: cleanQuery,
          mode: 'live',
          message: `Retrieved ${posts.length} accessible public posts from X API v2.`,
          posts,
          metrics: summarizePosts(posts),
          propagation: calculatePropagationMetrics(
            posts.map((p) => ({
              timestamp: p.publishedAt,
              platform: 'X',
              engagements: p.likes + p.comments + p.shares,
            }))
          ),
        };
      } catch (err) {
        return {
          platform,
          query: cleanQuery,
          mode: 'error',
          message: `X API v2 request failed: ${err instanceof Error ? err.message : String(err)}. Check API tier permissions and server credentials.`,
          posts: [],
          metrics: summarizePosts([]),
          propagation: calculatePropagationMetrics([]),
        };
      }
    }
  }

  // Official YouTube Data API v3 live path when YOUTUBE_API_KEY is configured
  if (platform === 'YouTube') {
    const ytKey = process.env.YOUTUBE_API_KEY?.trim();
    if (ytKey) {
      try {
        const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
        searchUrl.searchParams.set('part', 'snippet');
        searchUrl.searchParams.set('q', cleanQuery);
        searchUrl.searchParams.set('type', 'video');
        searchUrl.searchParams.set('order', 'date');
        searchUrl.searchParams.set('maxResults', '10');
        searchUrl.searchParams.set('key', ytKey);

        const sRes = await fetch(searchUrl.toString());
        if (!sRes.ok) throw new Error(`YouTube Search API returned HTTP ${sRes.status}`);
        const sJson = (await sRes.json()) as {
          items?: Array<{
            id?: { videoId?: string };
            snippet?: {
              title?: string;
              description?: string;
              channelTitle?: string;
              publishedAt?: string;
            };
          }>;
        };

        const ids = (sJson.items || [])
          .map((it) => it.id?.videoId)
          .filter((v): v is string => Boolean(v));

        const statsMap = new Map<string, { views: number; likes: number; comments: number }>();
        if (ids.length > 0) {
          const vUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
          vUrl.searchParams.set('part', 'statistics');
          vUrl.searchParams.set('id', ids.join(','));
          vUrl.searchParams.set('key', ytKey);
          const vRes = await fetch(vUrl.toString());
          if (vRes.ok) {
            const vJson = (await vRes.json()) as {
              items?: Array<{
                id: string;
                statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
              }>;
            };
            for (const v of vJson.items || []) {
              statsMap.set(v.id, {
                views: Number(v.statistics?.viewCount || 0),
                likes: Number(v.statistics?.likeCount || 0),
                comments: Number(v.statistics?.commentCount || 0),
              });
            }
          }
        }

        const posts: SocialPost[] = (sJson.items || [])
          .filter((it) => Boolean(it.id?.videoId))
          .map((it) => {
            const vid = it.id!.videoId!;
            const st = statsMap.get(vid) || { views: 0, likes: 0, comments: 0 };
            const body = `${it.snippet?.title || ''} — ${it.snippet?.description || ''}`.slice(0, 260);
            return {
              id: vid,
              platform: 'YouTube',
              authorHandle: it.snippet?.channelTitle || 'YouTube Channel',
              text: body,
              publishedAt: it.snippet?.publishedAt || new Date().toISOString(),
              views: st.views,
              likes: st.likes,
              comments: st.comments,
              shares: 0, // YouTube API does not expose share counts
              hashtags: extractHashtags(body),
              url: `https://www.youtube.com/watch?v=${vid}`,
            };
          });

        return {
          platform,
          query: cleanQuery,
          mode: 'live',
          message: `Retrieved ${posts.length} public videos from YouTube Data API v3.`,
          posts,
          metrics: summarizePosts(posts),
          propagation: calculatePropagationMetrics(
            posts.map((p) => ({
              timestamp: p.publishedAt,
              platform: 'YouTube',
              engagements: p.likes + p.comments,
            }))
          ),
        };
      } catch (err) {
        return {
          platform,
          query: cleanQuery,
          mode: 'error',
          message: `YouTube Data API v3 request failed: ${err instanceof Error ? err.message : String(err)}.`,
          posts: [],
          metrics: summarizePosts([]),
          propagation: calculatePropagationMetrics([]),
        };
      }
    }
  }

  // Explicitly unconfigured Meta / X / YouTube path: NEVER silently fake live data
  if (!allowDemo) {
    const envName =
      platform === 'X'
        ? 'X_BEARER_TOKEN'
        : platform === 'Instagram'
          ? 'INSTAGRAM_ACCESS_TOKEN'
          : platform === 'YouTube'
            ? 'YOUTUBE_API_KEY'
            : 'FACEBOOK_ACCESS_TOKEN';
    return {
      platform,
      query: cleanQuery,
      mode: 'unconfigured',
      message: `${platform} official API access (${envName}) is not configured in this environment. No private scraping is performed. Enable Demonstration Mode explicitly to preview the workflow using clearly labeled sample records.`,
      posts: [],
      metrics: summarizePosts([]),
      propagation: calculatePropagationMetrics([]),
    };
  }

  // Opt-in clearly labeled Demonstration Mode
  const demoPosts = buildDemoPosts(platform, cleanQuery);
  return {
    platform,
    query: cleanQuery,
    mode: 'demo',
    message: `DEMONSTRATION DATA ONLY — ${platform} official API is not connected. Showing ${demoPosts.length} clearly labeled sample records to demonstrate monitoring, hashtags, engagement metrics, and propagation calculations.`,
    posts: demoPosts,
    metrics: summarizePosts(demoPosts),
    propagation: calculatePropagationMetrics(
      demoPosts.map((p) => ({
        timestamp: p.publishedAt,
        platform,
        engagements: p.likes + p.comments + p.shares,
      }))
    ),
  };
}

/**
 * Compares 24-hour spread volume across X, Instagram, Facebook, and YouTube.
 * Uses live official APIs when configured; otherwise requires explicit allowDemo=true
 * and clearly labels the illustrative 24-hour demonstration dataset
 * (Facebook: 8,000, X: 5,000, Instagram: 3,000, YouTube: 1,000 videos).
 */
export async function compareAllPlatforms(
  query: string,
  allowDemo: boolean
): Promise<CrossPlatformComparisonResponse> {
  const clean = query.trim() || 'sample viral claim';
  const [xRes, igRes, fbRes, ytRes] = await Promise.all([
    searchSocialPlatform('X', clean, false),
    searchSocialPlatform('Instagram', clean, false),
    searchSocialPlatform('Facebook', clean, false),
    searchSocialPlatform('YouTube', clean, false),
  ]);

  const anyLive = [xRes, igRes, fbRes, ytRes].some((r) => r.mode === 'live');
  const rawEntries: Array<Omit<PlatformComparisonEntry, 'sharePct'>> = [];

  if (anyLive && !allowDemo) {
    for (const r of [xRes, igRes, fbRes, ytRes]) {
      rawEntries.push({
        platform: r.platform,
        label: r.platform === 'X' ? 'X (Twitter)' : r.platform,
        unit: r.platform === 'YouTube' ? 'videos' : 'posts',
        count: r.metrics.matchingPosts,
        engagements: r.metrics.totalLikes + r.metrics.totalComments + r.metrics.totalShares,
        mode: r.mode === 'live' ? 'live' : 'unconfigured',
      });
    }
  } else if (allowDemo) {
    // Explicit 24-hour Demonstration Scenario matching the platform spread specification
    rawEntries.push(
      { platform: 'Facebook', label: 'Facebook', unit: 'posts', count: 8000, engagements: 142500, mode: 'demo' },
      { platform: 'X', label: 'X (Twitter)', unit: 'posts', count: 5000, engagements: 96400, mode: 'demo' },
      { platform: 'Instagram', label: 'Instagram', unit: 'posts', count: 3000, engagements: 74200, mode: 'demo' },
      { platform: 'YouTube', label: 'YouTube', unit: 'videos', count: 1000, engagements: 58900, mode: 'demo' }
    );
  } else {
    rawEntries.push(
      { platform: 'Facebook', label: 'Facebook', unit: 'posts', count: 0, engagements: 0, mode: 'unconfigured' },
      { platform: 'X', label: 'X (Twitter)', unit: 'posts', count: 0, engagements: 0, mode: 'unconfigured' },
      { platform: 'Instagram', label: 'Instagram', unit: 'posts', count: 0, engagements: 0, mode: 'unconfigured' },
      { platform: 'YouTube', label: 'YouTube', unit: 'videos', count: 0, engagements: 0, mode: 'unconfigured' }
    );
  }

  const totalVolume = rawEntries.reduce((s, e) => s + e.count, 0);
  const platforms: PlatformComparisonEntry[] = rawEntries
    .map((e) => ({
      ...e,
      sharePct: totalVolume > 0 ? Number(((e.count / totalVolume) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const top = totalVolume > 0 ? platforms[0] : null;
  const mode: CrossPlatformComparisonResponse['mode'] =
    anyLive && !allowDemo
      ? platforms.every((p) => p.mode === 'live')
        ? 'live'
        : 'mixed'
      : 'demo';

  return {
    query: clean,
    mode,
    windowLabel: 'Last 24 hours',
    topPlatform: top?.platform ?? null,
    topAnswer: top
      ? `${top.label} (${top.count.toLocaleString()} ${top.unit}, ${top.sharePct}% share)`
      : 'Connect official API tokens or preview Demonstration Scenario.',
    totalVolume,
    platforms,
    note:
      mode === 'demo'
        ? 'DEMONSTRATION 24H SCENARIO — Official Meta/X/YouTube API tokens are absent, so sample counts (Facebook 8,000, X 5,000, Instagram 3,000, YouTube 1,000 videos) illustrate cross-platform ranking.'
        : 'Aggregated strictly from accessible official platform APIs configured on the server.',
  };
}
