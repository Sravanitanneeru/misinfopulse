import { runNlpPipeline } from './nlp.ts';

export type NewsSector =
  | 'Politics'
  | 'Health'
  | 'Education'
  | 'Technology'
  | 'Entertainment'
  | 'Business'
  | 'Sports'
  | 'International Affairs';

export type SentimentLabel = 'Positive' | 'Negative' | 'Neutral' | 'Questioning' | 'Uncertain';

export const ALL_SECTORS: NewsSector[] = [
  'Politics',
  'Health',
  'Education',
  'Technology',
  'Entertainment',
  'Business',
  'Sports',
  'International Affairs',
];

const SECTOR_LEXICON: Record<NewsSector, string[]> = {
  Politics: [
    'election', 'vote', 'voter', 'ballot', 'parliament', 'senate', 'congress', 'lawmaker',
    'president', 'minister', 'governor', 'mayor', 'legislation', 'bill', 'policy', 'court',
    'supreme', 'constitution', 'campaign', 'party', 'political', 'government', 'zoning',
    'ordinance', 'committee', 'referendum', 'democracy', 'council', 'bipartisan', 'poll',
  ],
  Health: [
    'health', 'hospital', 'vaccine', 'virus', 'viral', 'doctor', 'patient', 'disease',
    'cancer', 'diabetes', 'heart', 'medicine', 'medical', 'clinical', 'trial', 'pharma',
    'drug', 'therapy', 'surgery', 'symptom', 'fda', 'who', 'epidemic', 'flu', 'cure',
    'blood', 'mental', 'nutrition', 'diet', 'sleep', 'pharmacy', 'diagnosis', 'clinic',
  ],
  Education: [
    'school', 'university', 'college', 'student', 'teacher', 'professor', 'curriculum',
    'degree', 'exam', 'tuition', 'scholarship', 'campus', 'library', 'classroom', 'academic',
    'literacy', 'graduation', 'faculty', 'course', 'education', 'undergraduate', 'research',
    'textbook', 'semester', 'enrollment', 'superintendent', 'board', 'training',
  ],
  Technology: [
    'ai', 'software', 'app', 'smartphone', 'phone', 'computer', 'cybersecurity', 'hacker',
    'data', 'cloud', 'server', 'chip', 'semiconductor', 'battery', 'internet', 'broadband',
    '5g', 'wifi', 'network', 'algorithm', 'robot', 'encryption', 'firmware', 'tech',
    'digital', 'satellite', 'solar', 'quantum', 'code', 'security', 'patch', 'browser',
    'privacy', 'microchip', 'router', 'device', 'wireless', 'platform',
  ],
  Entertainment: [
    'movie', 'film', 'actor', 'actress', 'singer', 'music', 'album', 'concert', 'celebrity',
    'netflix', 'streaming', 'show', 'television', 'tv', 'series', 'director', 'box office',
    'award', 'oscar', 'festival', 'comedy', 'drama', 'trailer', 'pop', 'star', 'studio',
    'hollywood', 'theater', 'gaming', 'video game', 'novel', 'book',
  ],
  Business: [
    'bank', 'economy', 'economic', 'inflation', 'market', 'stock', 'finance', 'financial',
    'interest rate', 'unemployment', 'jobs', 'retail', 'sales', 'company', 'corporate',
    'ceo', 'startup', 'merger', 'revenue', 'profit', 'investment', 'investor', 'bond',
    'mortgage', 'credit', 'tax', 'trade', 'export', 'import', 'supply chain', 'budget',
    'quarterly', 'treasury', 'manufacturing', 'dollar', 'currency', 'debt', 'wage',
  ],
  Sports: [
    'football', 'soccer', 'cricket', 'basketball', 'tennis', 'baseball', 'olympic',
    'stadium', 'coach', 'player', 'team', 'championship', 'tournament', 'league', 'goal',
    'match', 'score', 'season', 'athlete', 'medal', 'fifa', 'nba', 'world cup', 'race',
    'marathon', 'referee', 'trophy', 'finals', 'playoff', 'club',
  ],
  'International Affairs': [
    'united nations', 'un', 'treaty', 'embassy', 'diplomat', 'diplomatic', 'foreign',
    'border', 'summit', 'sanctions', 'nato', 'alliance', 'ambassador', 'global', 'bilateral',
    'maritime', 'refugee', 'humanitarian', 'envoy', 'geopolitical', 'sovereignty',
    'export', 'international', 'tariff', 'conflict', 'ceasefire', 'vienna', 'geneva',
    'multilateral', 'nation', 'nations',
  ],
};

export interface SectorClassification {
  sector: NewsSector;
  confidence: number;
  matchedTerms: string[];
  scores: Array<{ sector: NewsSector; score: number }>;
}

export function classifySector(text: string): SectorClassification {
  const lower = text.toLowerCase();
  const tokens = runNlpPipeline(text).cleanedTokens;
  const tokenSet = new Set(tokens);

  const rawScores: Array<{ sector: NewsSector; raw: number; hits: string[] }> = ALL_SECTORS.map(
    (sector) => {
      const keywords = SECTOR_LEXICON[sector];
      let raw = 0;
      const hits: string[] = [];

      for (const kw of keywords) {
        if (kw.includes(' ')) {
          if (lower.includes(kw)) {
            raw += 2.2;
            hits.push(kw);
          }
        } else {
          if (tokenSet.has(kw)) {
            raw += 1.4;
            hits.push(kw);
          } else if (lower.includes(kw) && kw.length >= 5) {
            raw += 0.9;
            hits.push(kw);
          }
        }
      }

      return { sector, raw, hits: Array.from(new Set(hits)).slice(0, 6) };
    }
  );

  rawScores.sort((a, b) => b.raw - a.raw);
  const top = rawScores[0];
  const total = rawScores.reduce((sum, s) => sum + s.raw, 0);

  if (!top || top.raw === 0) {
    return {
      sector: 'International Affairs',
      confidence: 20,
      matchedTerms: [],
      scores: ALL_SECTORS.map((sector) => ({ sector, score: 12.5 })),
    };
  }

  const normalizedScores = rawScores.map((s) => ({
    sector: s.sector,
    score: total > 0 ? Number(((s.raw / total) * 100).toFixed(1)) : 0,
  }));

  const confidence = Math.max(25, Math.min(96, Math.round((top.raw / (total || 1)) * 100)));

  return {
    sector: top.sector,
    confidence,
    matchedTerms: top.hits,
    scores: normalizedScores,
  };
}

export interface CommentSentimentItem {
  comment: string;
  sentiment: SentimentLabel;
  score: number;
  cues: string[];
}

export interface SentimentAnalysisResult {
  totalComments: number;
  distribution: Array<{ sentiment: SentimentLabel; count: number; percentage: number }>;
  items: CommentSentimentItem[];
  note: string;
}

const POSITIVE_WORDS = [
  'good', 'great', 'helpful', 'clear', 'true', 'accurate', 'verified', 'thank', 'thanks',
  'informative', 'reliable', 'support', 'glad', 'excellent', 'solid', 'trust', 'credible',
  'confirmed', 'appreciate', 'awesome', 'love', 'agree', 'smart', 'transparent', 'well',
];

const NEGATIVE_WORDS = [
  'fake', 'false', 'lie', 'lies', 'scam', 'terrible', 'awful', 'dangerous', 'misleading',
  'wrong', 'hate', 'angry', 'horrible', 'nonsense', 'rubbish', 'fraud', 'corrupt', 'panic',
  'propaganda', 'hoax', 'trash', 'bad', 'worst', 'stop', 'boycott', 'unacceptable', 'alarming',
];

const QUESTIONING_CUES = [
  '?', 'source', 'proof', 'citation', 'where did', 'is this real', 'is this true',
  'fact check', 'verify', 'verified?', 'who said', 'evidence', 'link', 'study',
  'how do we know', 'can anyone confirm', 'really',
];

const UNCERTAIN_CUES = [
  'maybe', 'perhaps', 'not sure', 'unsure', 'unclear', 'hard to tell', 'could be',
  'might be', 'doubt', 'skeptical', 'waiting', 'need more', 'unconfirmed', 'possibly',
  'allegedly', 'rumor', 'depends', 'idk', 'confused',
];

export function analyzeCommentSentiment(rawComments: string[]): SentimentAnalysisResult {
  const counts: Record<SentimentLabel, number> = {
    Positive: 0,
    Negative: 0,
    Neutral: 0,
    Questioning: 0,
    Uncertain: 0,
  };

  const items: CommentSentimentItem[] = rawComments
    .map((c) => c.trim())
    .filter((c) => c.length > 0)
    .slice(0, 100)
    .map((comment) => {
      const lower = comment.toLowerCase();
      const tokens = lower.match(/[a-z']+/g) || [];

      const qHits = QUESTIONING_CUES.filter((cue) => lower.includes(cue));
      const uHits = UNCERTAIN_CUES.filter((cue) => lower.includes(cue));
      const pHits = tokens.filter((t) => POSITIVE_WORDS.includes(t));
      const nHits = tokens.filter((t) => NEGATIVE_WORDS.includes(t));

      let sentiment: SentimentLabel = 'Neutral';
      let score = 0;
      let cues: string[] = [];

      if (qHits.length >= 1 && qHits.length >= uHits.length) {
        sentiment = 'Questioning';
        score = Math.min(1, 0.5 + qHits.length * 0.2);
        cues = qHits.slice(0, 3);
      } else if (uHits.length >= 1) {
        sentiment = 'Uncertain';
        score = Math.min(1, 0.5 + uHits.length * 0.2);
        cues = uHits.slice(0, 3);
      } else if (nHits.length > pHits.length) {
        sentiment = 'Negative';
        score = Math.min(1, 0.45 + (nHits.length - pHits.length) * 0.22);
        cues = Array.from(new Set(nHits)).slice(0, 3);
      } else if (pHits.length > nHits.length) {
        sentiment = 'Positive';
        score = Math.min(1, 0.45 + (pHits.length - nHits.length) * 0.22);
        cues = Array.from(new Set(pHits)).slice(0, 3);
      } else {
        sentiment = 'Neutral';
        score = 0.5;
        cues = [];
      }

      counts[sentiment] += 1;
      return {
        comment,
        sentiment,
        score: Number((score * 100).toFixed(0)),
        cues,
      };
    });

  const total = items.length;
  const order: SentimentLabel[] = ['Positive', 'Negative', 'Neutral', 'Questioning', 'Uncertain'];
  const distribution = order.map((sentiment) => ({
    sentiment,
    count: counts[sentiment],
    percentage: total > 0 ? Number(((counts[sentiment] / total) * 100).toFixed(1)) : 0,
  }));

  return {
    totalComments: total,
    distribution,
    items,
    note:
      'Observed public reaction indicators derived from lexicon and phrasing analysis. Views, likes, or positive comments do not directly prove factual belief.',
  };
}

/**
 * Compute Jaccard similarity between two claim/evidence strings (0 to 100%).
 */
export function computeClaimSimilarity(textA: string, textB: string): number {
  const a = new Set(runNlpPipeline(textA).stemmedTokens);
  const b = new Set(runNlpPipeline(textB).stemmedTokens);
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const tok of a) {
    if (b.has(tok)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return Number(((intersection / union) * 100).toFixed(1));
}

export interface PropagationObservation {
  timestamp: string;
  platform: 'Instagram' | 'Facebook' | 'X' | 'YouTube' | 'Web';
  engagements?: number;
}

export interface PropagationMetrics {
  totalObservations: number;
  earliestObserved: string | null;
  latestObserved: string | null;
  elapsedHours: number;
  estimatedPostsPerHour: number;
  peakHourlyPosts: number;
  platformCounts: Array<{ platform: string; count: number }>;
  hourlyTimeline: Array<{ hour: string; posts: number; engagements: number }>;
  crossPlatformCount: number;
}

export function calculatePropagationMetrics(
  observations: PropagationObservation[]
): PropagationMetrics {
  const valid = observations
    .map((obs) => ({
      ...obs,
      ms: new Date(obs.timestamp).getTime(),
      engagements: Number(obs.engagements) || 0,
    }))
    .filter((o) => Number.isFinite(o.ms))
    .sort((a, b) => a.ms - b.ms);

  if (valid.length === 0) {
    return {
      totalObservations: 0,
      earliestObserved: null,
      latestObserved: null,
      elapsedHours: 0,
      estimatedPostsPerHour: 0,
      peakHourlyPosts: 0,
      platformCounts: [],
      hourlyTimeline: [],
      crossPlatformCount: 0,
    };
  }

  const earliestMs = valid[0].ms;
  const latestMs = valid[valid.length - 1].ms;
  const elapsedHours = Math.max(1 / 6, (latestMs - earliestMs) / 3600000);
  const estimatedPostsPerHour = Number((valid.length / elapsedHours).toFixed(2));

  const platMap = new Map<string, number>();
  const hourMap = new Map<string, { hour: string; posts: number; engagements: number; ms: number }>();

  for (const item of valid) {
    platMap.set(item.platform, (platMap.get(item.platform) || 0) + 1);
    const d = new Date(item.ms);
    d.setMinutes(0, 0, 0);
    const key = d.toISOString();
    const label = d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
    });
    const bucket = hourMap.get(key) || { hour: label, posts: 0, engagements: 0, ms: d.getTime() };
    bucket.posts += 1;
    bucket.engagements += item.engagements;
    hourMap.set(key, bucket);
  }

  const hourlyTimeline = Array.from(hourMap.values())
    .sort((a, b) => a.ms - b.ms)
    .map(({ hour, posts, engagements }) => ({ hour, posts, engagements }));

  const peakHourlyPosts = hourlyTimeline.reduce((m, h) => Math.max(m, h.posts), 0);

  return {
    totalObservations: valid.length,
    earliestObserved: new Date(earliestMs).toISOString(),
    latestObserved: new Date(latestMs).toISOString(),
    elapsedHours: Number(elapsedHours.toFixed(2)),
    estimatedPostsPerHour,
    peakHourlyPosts,
    platformCounts: Array.from(platMap.entries()).map(([platform, count]) => ({
      platform,
      count,
    })),
    hourlyTimeline,
    crossPlatformCount: platMap.size,
  };
}
