import type { SentimentLabel } from './sectorAndSentiment.ts';

export interface ViralPredictionInput {
  previousSharingRate: number; // shares per hour
  currentEngagement: number; // likes + comments + shares
  timeIntervalHours: number; // hours elapsed
  sentiment: SentimentLabel;
  platformCount: number; // 1 to 4 platforms
}

export interface ViralFactor {
  feature: string;
  inputValue: string;
  impact: number; // contribution to log-odds score
  direction: 'Increases' | 'Neutral' | 'Reduces';
}

export interface ViralPredictionResult {
  potential: 'Low Viral Potential' | 'Medium Viral Potential' | 'High Viral Potential';
  probability: number; // 0..100
  engagementVelocity: number; // engagements per hour
  logOdds: number;
  summary: string;
  factors: ViralFactor[];
  modelNote: string;
}

const SENTIMENT_WEIGHTS: Record<SentimentLabel, number> = {
  Negative: 0.72, // fear/outrage historically drives faster reshares
  Questioning: 0.48,
  Uncertain: 0.25,
  Positive: 0.12,
  Neutral: -0.35,
};

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, z))));
}

/**
 * Predicts whether a news item has Low, Medium, or High Viral Potential
 * using a calibrated logistic scoring model over 5 propagation features:
 * previous sharing rate, current engagement, time interval, sentiment,
 * and cross-platform spread count.
 */
export function predictViralPotential(raw: ViralPredictionInput): ViralPredictionResult {
  const prevRate = Math.max(0, Math.min(100000, Number(raw.previousSharingRate) || 0));
  const engagement = Math.max(0, Math.min(10000000, Number(raw.currentEngagement) || 0));
  const hours = Math.max(0.25, Math.min(720, Number(raw.timeIntervalHours) || 1));
  const platforms = Math.max(1, Math.min(4, Math.round(Number(raw.platformCount) || 1)));
  const sentiment: SentimentLabel =
    raw.sentiment in SENTIMENT_WEIGHTS ? raw.sentiment : 'Neutral';

  const engagementVelocity = Number((engagement / hours).toFixed(1));

  // Sublinear log-scaled feature contributions (realistic diminishing returns)
  const fRate = Math.min(2.4, Math.log10(1 + prevRate) * 0.72) - 1.1;
  const fEngagement = Math.min(2.1, Math.log10(1 + engagement) * 0.52) - 1.25;
  const fVelocity = Math.min(1.6, Math.log10(1 + engagementVelocity) * 0.44) - 0.85;
  const fTime = hours <= 6 ? 0.55 : hours <= 24 ? 0.22 : -0.25 * Math.min(2.2, Math.log2(hours / 24));
  const fSentiment = SENTIMENT_WEIGHTS[sentiment];
  const fPlatforms = (platforms - 1.6) * 0.58;

  const bias = -0.15;
  const logOdds = bias + fRate + fEngagement + fVelocity + fTime + fSentiment + fPlatforms;
  const probability = Number((sigmoid(logOdds) * 100).toFixed(1));

  let potential: ViralPredictionResult['potential'] = 'Low Viral Potential';
  if (probability >= 68) potential = 'High Viral Potential';
  else if (probability >= 38) potential = 'Medium Viral Potential';

  const toDir = (val: number): ViralFactor['direction'] =>
    val > 0.1 ? 'Increases' : val < -0.1 ? 'Reduces' : 'Neutral';

  const factors: ViralFactor[] = [
    {
      feature: 'Previous Sharing Rate',
      inputValue: `${prevRate.toLocaleString()} shares/hr`,
      impact: Number(fRate.toFixed(2)),
      direction: toDir(fRate),
    },
    {
      feature: 'Current Engagement',
      inputValue: `${engagement.toLocaleString()} total (${engagementVelocity.toLocaleString()}/hr)`,
      impact: Number((fEngagement + fVelocity * 0.5).toFixed(2)),
      direction: toDir(fEngagement + fVelocity * 0.5),
    },
    {
      feature: 'Time Interval',
      inputValue: `${hours} hour(s)`,
      impact: Number(fTime.toFixed(2)),
      direction: toDir(fTime),
    },
    {
      feature: 'Public Sentiment',
      inputValue: sentiment,
      impact: Number(fSentiment.toFixed(2)),
      direction: toDir(fSentiment),
    },
    {
      feature: 'Number of Platforms',
      inputValue: `${platforms} platform(s)`,
      impact: Number(fPlatforms.toFixed(2)),
      direction: toDir(fPlatforms),
    },
  ];

  const summary =
    potential === 'High Viral Potential'
      ? `High likelihood (${probability}%) of rapid continued spread across ${platforms} platform(s) driven by ${prevRate.toLocaleString()} shares/hr and ${sentiment.toLowerCase()} public reaction.`
      : potential === 'Medium Viral Potential'
        ? `Moderate likelihood (${probability}%) of expanding further if additional platforms amplify the claim within the next ${Math.max(4, Math.round(hours))} hours.`
        : `Low likelihood (${probability}%) of viral breakout based on current engagement velocity (${engagementVelocity.toLocaleString()}/hr) and limited cross-platform reach.`;

  return {
    potential,
    probability,
    engagementVelocity,
    logOdds: Number(logOdds.toFixed(3)),
    summary,
    factors,
    modelNote:
      'Calibrated logistic risk estimator over 5 normalized propagation features (sharing rate, engagement velocity, time window, sentiment, and platform count).',
  };
}
