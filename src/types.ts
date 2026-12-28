export type AppRoute =
  | 'home'
  | 'dashboard'
  | 'analyze'
  | 'url-verify'
  | 'sources'
  | 'social-instagram'
  | 'social-facebook'
  | 'social-x'
  | 'social-youtube'
  | 'propagation'
  | 'sharing'
  | 'reactions'
  | 'sectors'
  | 'geography'
  | 'history'
  | 'reports'
  | 'settings'
  | 'about'
  | 'contact'
  | 'login'
  | 'register'
  | 'profile';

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
export type SocialPlatform = 'Instagram' | 'Facebook' | 'X' | 'YouTube';

export interface SectorClassification {
  sector: NewsSector;
  confidence: number;
  matchedTerms: string[];
  scores: Array<{ sector: NewsSector; score: number }>;
}

export interface KeywordAttribution {
  term: string;
  weight: number;
  contribution: number;
  direction: 'FAKE' | 'REAL';
  tfidf: number;
}

export interface StylometricFeatures {
  exclamationCount: number;
  questionCount: number;
  uppercaseRatio: number;
  allCapsWordCount: number;
  digitDensity: number;
  quoteCount: number;
  avgWordLength: number;
  sensationalHitCount: number;
  attributionHitCount: number;
  sensationalMatches: string[];
  attributionMatches: string[];
  urgencySignal: boolean;
}

export interface PredictionResult {
  headline: string;
  prediction: 'REAL' | 'FAKE';
  confidence: number;
  fakeProbability: number;
  realProbability: number;
  svmMargin: number;
  riskLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  propagationScore: number;
  propagationLabel: 'Contained' | 'Watch' | 'Elevated' | 'Viral Risk';
  summary: string;
  explanation: string;
  keywords: KeywordAttribution[];
  sector?: SectorClassification;
  pipeline: {
    originalWordCount: number;
    cleanedTokenCount: number;
    cleanedSample: string[];
    stemmedSample: string[];
    bigramSample: string[];
    stylometry: StylometricFeatures;
  };
  analyzedAt: string;
}

export interface GroundedSource {
  title: string;
  url: string;
  snippet?: string;
  publisher?: string;
  publishedAt?: string | null;
  provider?: string;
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

export interface ModelPredictionSummary {
  id: 'svm' | 'logreg' | 'rf';
  name: string;
  features: string;
  prediction: 'REAL' | 'FAKE';
  confidence: number;
  fakeProbability: number;
  holdoutAccuracy: number;
}

export interface EnsembleAnalysisResult {
  prediction: 'REAL' | 'FAKE';
  predictionLabel: 'Potentially Fake' | 'Likely Real';
  confidence: number;
  fakeProbability: number;
  realProbability: number;
  models: ModelPredictionSummary[];
  corpusMatch: {
    matched: boolean;
    similarity: number;
    matchedLabel: 'REAL' | 'FAKE' | null;
    matchedTopic: string | null;
    matchedSnippet: string | null;
  };
}

export interface GlobalVerificationResult {
  finalVerdict: 'REAL' | 'FAKE' | 'UNVERIFIED';
  verdictLabel?: 'Potentially Fake' | 'Likely Real' | 'Unverified';
  finalConfidence?: number;
  verdictReason?: string;
  mlResult: PredictionResult;
  modelEnsemble?: EnsembleAnalysisResult;
  sourceComparison?: SourceComparisonRow[];
  sector: SectorClassification;
  evidence: {
    status: 'live' | 'unavailable' | 'error';
    verdict: 'REAL' | 'FAKE' | 'UNVERIFIED';
    providerLabel?: string;
    timeframeChecked?: string;
    summary: string;
    mainClaims: string[];
    supportingEvidence: string[];
    contradictoryEvidence: string[];
    sources: GroundedSource[];
    errorMessage?: string;
    checkedAt: string;
  };
  evidenceSimilarity: number;
  extractedUrlMeta: {
    url: string;
    hostname: string;
    isHttps: boolean;
    fetchStatus: 'fetched' | 'fallback';
    fetchNote: string;
    extractedTitle: string;
    extractedExcerpt: string;
    domainScore: number;
    signals: {
      hasSuspiciousTld: boolean;
      hasClickbaitSlug: boolean;
      hasNumericSpamHost: boolean;
    };
  } | null;
  disclaimer: string;
}

export interface SourceCredibilityResult {
  status: 'live' | 'unavailable' | 'error';
  publisher: string;
  assessmentSummary: string;
  verificationStatus: 'Corroborated' | 'Mixed Signals' | 'Insufficient Record' | 'Caution Advised';
  criteriaNotes: string[];
  relatedSources: GroundedSource[];
  isHttps: boolean | null;
  errorMessage?: string;
  checkedAt: string;
}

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
  hashtags?: string[];
  url: string;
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
    topHashtags?: Array<{ tag: string; count: number }>;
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

export interface ViralPredictionResult {
  potential: 'Low Viral Potential' | 'Medium Viral Potential' | 'High Viral Potential';
  probability: number;
  engagementVelocity: number;
  logOdds: number;
  summary: string;
  factors: Array<{
    feature: string;
    inputValue: string;
    impact: number;
    direction: 'Increases' | 'Neutral' | 'Reduces';
  }>;
  modelNote: string;
}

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
  platform: SocialPlatform;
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

export interface IntegrationStatus {
  svmEngine: { configured: boolean; label: string; detail: string };
  geminiSearch: { configured: boolean; label: string; detail: string };
  xApi: { configured: boolean; label: string; detail: string };
  instagramApi: { configured: boolean; label: string; detail: string };
  facebookApi: { configured: boolean; label: string; detail: string };
  youtubeApi?: { configured: boolean; label: string; detail: string };
}

export interface SentimentAnalysisResult {
  totalComments: number;
  distribution: Array<{ sentiment: SentimentLabel; count: number; percentage: number }>;
  items: Array<{
    comment: string;
    sentiment: SentimentLabel;
    score: number;
    cues: string[];
  }>;
  note: string;
}

export interface ModelMetrics {
  algorithm: string;
  vectorizer: string;
  datasetSize: number;
  trainSize: number;
  testSize: number;
  realCount: number;
  fakeCount: number;
  vocabularySize: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  crossValidationAccuracy: number;
  confusionMatrix: {
    tp: number;
    tn: number;
    fp: number;
    fn: number;
  };
  topFakeTerms: Array<{ term: string; weight: number }>;
  topRealTerms: Array<{ term: string; weight: number }>;
  trainedAt: string;
  evaluationNote: string;
}

export interface SampleHeadline {
  id: string;
  label: string;
  topic: string;
  text: string;
}

export interface SavedAnalysis {
  id: string;
  ownerId: string;
  headline: string;
  contentSnippet: string;
  contentLength: number;
  prediction: 'REAL' | 'FAKE';
  confidence: number;
  riskLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  svmMargin: number;
  propagationScore: number;
  summary: string;
  explanation: string;
  topKeywords: string[];
  createdAt: Date | null;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  organization: string;
  role: 'analyst';
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface UrlVerificationResult {
  url: string;
  hostname: string;
  isHttps: boolean;
  fetchStatus: 'fetched' | 'fallback';
  fetchNote: string;
  extractedTitle: string;
  extractedExcerpt: string;
  domainScore: number;
  signals: {
    hasSuspiciousTld: boolean;
    hasClickbaitSlug: boolean;
    hasNumericSpamHost: boolean;
  };
  analysis: PredictionResult;
}
