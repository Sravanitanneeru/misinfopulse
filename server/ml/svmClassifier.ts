import { TRAINING_CORPUS, type Label, type LabeledArticle } from './dataset.ts';
import { runNlpPipeline, type StylometricFeatures } from './nlp.ts';

interface SparseVector {
  indices: number[];
  values: number[];
}

export interface KeywordAttribution {
  term: string;
  weight: number;
  contribution: number;
  direction: 'FAKE' | 'REAL';
  tfidf: number;
}

export interface PredictionResult {
  headline: string;
  prediction: Label;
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

export interface ConfusionMatrix {
  tp: number; // True FAKE
  tn: number; // True REAL
  fp: number; // REAL predicted as FAKE
  fn: number; // FAKE predicted as REAL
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
  confusionMatrix: ConfusionMatrix;
  topFakeTerms: Array<{ term: string; weight: number }>;
  topRealTerms: Array<{ term: string; weight: number }>;
  trainedAt: string;
  evaluationNote: string;
}

const HUMAN_SIGNAL_LABELS: Record<string, string> = {
  __sig_exclaim__: 'exclamation punctuation',
  __sig_multi_exclaim__: 'repeated exclamation marks',
  __sig_all_caps__: 'excessive uppercase words',
  __sig_urgency__: 'urgency / share-bait framing',
  __sig_sensational__: 'sensational language cue',
  __sig_heavy_sensational__: 'multiple sensational triggers',
  __sig_attribution__: 'source attribution phrase',
  __sig_strong_attribution__: 'strong institutional attribution',
  __sig_quotes__: 'quoted material',
  __sig_stats__: 'numeric / statistical density',
};

function prettifyTerm(term: string): string {
  return HUMAN_SIGNAL_LABELS[term] || term;
}

/** Deterministic PRNG (Mulberry32) so evaluation metrics are reproducible every boot. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

class LinearSvmTfidfModel {
  private vocab = new Map<string, number>();
  private indexToTerm: string[] = [];
  private idf: number[] = [];
  private weights: number[] = [];
  private bias = 0;
  private calibrationScale = 3.2;

  fit(articles: LabeledArticle[], opts?: { lambda?: number; epochs?: number; seed?: number }) {
    const lambda = opts?.lambda ?? 0.008;
    const epochs = opts?.epochs ?? 28;
    const seed = opts?.seed ?? 42;

    const tokenized = articles.map((doc) => ({
      y: doc.label === 'FAKE' ? 1 : -1,
      features: runNlpPipeline(doc.text).features,
    }));

    // Build vocabulary and document frequency (ignore ultra-rare single-doc noise except strong signal tokens)
    const df = new Map<string, number>();
    for (const item of tokenized) {
      const seen = new Set(item.features);
      for (const tok of seen) {
        df.set(tok, (df.get(tok) || 0) + 1);
      }
    }

    this.vocab = new Map();
    this.indexToTerm = [];
    this.idf = [];
    const N = tokenized.length;

    const sortedTerms = Array.from(df.keys()).sort();
    for (const term of sortedTerms) {
      const count = df.get(term) || 0;
      const isSignal = term.startsWith('__sig_');
      const isBigram = term.includes(' ');
      if (isSignal || (!isBigram && count >= 1) || (isBigram && count >= 2)) {
        const idx = this.indexToTerm.length;
        this.vocab.set(term, idx);
        this.indexToTerm.push(term);
        // Smoothed IDF (matches scikit-learn TfidfVectorizer smooth_idf=True)
        this.idf.push(Math.log((1 + N) / (1 + count)) + 1);
      }
    }

    const vectors = tokenized.map((item) => ({
      y: item.y,
      vec: this.vectorizeFromFeatures(item.features),
    }));

    // Initialize weights & train Linear SVM with L2-regularized Hinge Loss (Pegasos / SGD)
    const dim = this.indexToTerm.length;
    this.weights = new Array(dim).fill(0);
    this.bias = 0;

    let step = 0;
    for (let epoch = 0; epoch < epochs; epoch++) {
      const shuffled = deterministicShuffle(vectors, seed + epoch * 17);
      for (const sample of shuffled) {
        step += 1;
        const eta = 1 / (lambda * (step + 45));
        const margin = sample.y * this.rawScore(sample.vec);

        // L2 shrinkage on weights (keep bias unregularized or lightly damped)
        const decay = 1 - eta * lambda;
        if (decay > 0) {
          for (let i = 0; i < dim; i++) {
            this.weights[i] *= decay;
          }
        }

        // Hinge loss subgradient update when margin < 1
        if (margin < 1) {
          const { indices, values } = sample.vec;
          for (let k = 0; k < indices.length; k++) {
            this.weights[indices[k]] += eta * sample.y * values[k];
          }
          this.bias += eta * sample.y * 0.35;
        }
      }
    }
  }

  private vectorizeFromFeatures(features: string[]): SparseVector {
    const counts = new Map<number, number>();
    for (const term of features) {
      const idx = this.vocab.get(term);
      if (idx !== undefined) {
        counts.set(idx, (counts.get(idx) || 0) + 1);
      }
    }

    const indices: number[] = [];
    const values: number[] = [];
    let normSq = 0;

    for (const [idx, tf] of counts.entries()) {
      // Sublinear TF scaling: 1 + ln(tf)
      const val = (1 + Math.log(tf)) * this.idf[idx];
      indices.push(idx);
      values.push(val);
      normSq += val * val;
    }

    if (normSq > 0) {
      const norm = Math.sqrt(normSq);
      for (let i = 0; i < values.length; i++) {
        values[i] /= norm;
      }
    }

    return { indices, values };
  }

  rawScore(vec: SparseVector): number {
    let score = this.bias;
    for (let i = 0; i < vec.indices.length; i++) {
      score += this.weights[vec.indices[i]] * vec.values[i];
    }
    return score;
  }

  scoreText(text: string): { margin: number; fakeProbability: number; vec: SparseVector } {
    const pipeline = runNlpPipeline(text);
    const vec = this.vectorizeFromFeatures(pipeline.features);
    const margin = this.rawScore(vec);
    const z = Math.max(-20, Math.min(20, this.calibrationScale * margin));
    const fakeProbability = 1 / (1 + Math.exp(-z));
    return { margin, fakeProbability, vec };
  }

  getVocabSize(): number {
    return this.indexToTerm.length;
  }

  getTopTerms(direction: 'FAKE' | 'REAL', limit = 10): Array<{ term: string; weight: number }> {
    const pairs = this.indexToTerm
      .map((term, idx) => ({ term, weight: this.weights[idx] }))
      .filter((p) => !p.term.startsWith('__sig_'));

    pairs.sort((a, b) => (direction === 'FAKE' ? b.weight - a.weight : a.weight - b.weight));
    return pairs.slice(0, limit).map((p) => ({
      term: p.term,
      weight: Number(p.weight.toFixed(3)),
    }));
  }

  explainPrediction(text: string): PredictionResult {
    const pipeline = runNlpPipeline(text);
    const vec = this.vectorizeFromFeatures(pipeline.features);
    const margin = this.rawScore(vec);

    // Calibrated probability using sigmoid over SVM decision margin
    const z = Math.max(-20, Math.min(20, this.calibrationScale * margin));
    const fakeProb = 1 / (1 + Math.exp(-z));
    const realProb = 1 - fakeProb;

    const prediction: Label = margin >= 0 ? 'FAKE' : 'REAL';
    const rawConf = prediction === 'FAKE' ? fakeProb : realProb;
    const confidence = Number((rawConf * 100).toFixed(1));

    let riskLevel: PredictionResult['riskLevel'];
    if (fakeProb >= 0.82) riskLevel = 'Critical';
    else if (fakeProb >= 0.58) riskLevel = 'High';
    else if (fakeProb >= 0.35) riskLevel = 'Moderate';
    else riskLevel = 'Low';

    // Exact per-feature dot-product contribution: w_i * tfidf_i
    const attributions: KeywordAttribution[] = [];
    for (let i = 0; i < vec.indices.length; i++) {
      const idx = vec.indices[i];
      const term = this.indexToTerm[idx];
      const tfidf = vec.values[i];
      const weight = this.weights[idx];
      const contribution = weight * tfidf;
      if (Math.abs(contribution) > 0.008) {
        attributions.push({
          term: prettifyTerm(term),
          weight: Number(weight.toFixed(3)),
          contribution: Number(contribution.toFixed(4)),
          direction: contribution >= 0 ? 'FAKE' : 'REAL',
          tfidf: Number(tfidf.toFixed(3)),
        });
      }
    }

    // Prioritize terms pushing toward the predicted class, plus strong counter-signals
    const sorted = attributions.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
    const keywords = sorted.slice(0, 10);

    // Derive propagation risk from fake probability + sensationalism + urgency signals
    const st = pipeline.stylometry;
    const viralBoost =
      (st.urgencySignal ? 22 : 0) +
      Math.min(20, st.sensationalHitCount * 9) +
      Math.min(12, st.exclamationCount * 4) +
      Math.min(10, st.allCapsWordCount * 3);
    const propagationScore = Math.max(
      4,
      Math.min(99, Math.round(fakeProb * 52 + viralBoost))
    );
    const propagationLabel: PredictionResult['propagationLabel'] =
      propagationScore >= 75
        ? 'Viral Risk'
        : propagationScore >= 52
          ? 'Elevated'
          : propagationScore >= 28
            ? 'Watch'
            : 'Contained';

    // First sentence or clipped snippet as headline
    const cleanText = text.trim().replace(/\s+/g, ' ');
    const firstSentence = cleanText.split(/(?<=[.!?])\s+/)[0] || cleanText;
    const headline =
      firstSentence.length > 110 ? firstSentence.slice(0, 107).trimEnd() + '...' : firstSentence;

    const topSupporting = keywords
      .filter((k) => k.direction === prediction)
      .slice(0, 3)
      .map((k) => `"${k.term}"`);

    const summary =
      prediction === 'FAKE'
        ? `The SVM classifier flagged this content as potentially misleading (${confidence}% confidence, ${riskLevel} risk) due to linguistic patterns consistent with misinformation or sensational reporting.`
        : `The SVM classifier evaluated this content as likely credible (${confidence}% confidence, ${riskLevel} risk), reflecting measured phrasing and attribution patterns typical of factual journalism.`;

    const detailParts: string[] = [];
    detailParts.push(
      `Decision hyperplane margin: ${margin >= 0 ? '+' : ''}${margin.toFixed(3)} (${prediction === 'FAKE' ? 'positive side → FAKE' : 'negative side → REAL'}).`
    );
    if (topSupporting.length > 0) {
      detailParts.push(
        `Strongest weighted signals driving the ${prediction} verdict: ${topSupporting.join(', ')}.`
      );
    }
    if (st.sensationalHitCount > 0) {
      detailParts.push(
        `Detected ${st.sensationalHitCount} sensational or clickbait cue${st.sensationalHitCount > 1 ? 's' : ''} (${st.sensationalMatches.slice(0, 3).join(', ')}).`
      );
    }
    if (st.attributionHitCount > 0) {
      detailParts.push(
        `Detected ${st.attributionHitCount} journalistic attribution cue${st.attributionHitCount > 1 ? 's' : ''} (${st.attributionMatches.slice(0, 3).join(', ')}).`
      );
    }
    if (st.exclamationCount >= 2 || st.allCapsWordCount >= 2) {
      detailParts.push(
        `Stylometric alert: ${st.exclamationCount} exclamation mark${st.exclamationCount === 1 ? '' : 's'} and ${st.allCapsWordCount} all-caps word${st.allCapsWordCount === 1 ? '' : 's'} elevate emotional framing.`
      );
    }
    if (vec.indices.length < 4) {
      detailParts.push(
        'Note: Very short text contains limited TF-IDF overlap with the training vocabulary; pasting a fuller paragraph improves reliability.'
      );
    }

    return {
      headline,
      prediction,
      confidence,
      fakeProbability: Number((fakeProb * 100).toFixed(1)),
      realProbability: Number((realProb * 100).toFixed(1)),
      svmMargin: Number(margin.toFixed(4)),
      riskLevel,
      propagationScore,
      propagationLabel,
      summary,
      explanation: detailParts.join(' '),
      keywords,
      pipeline: {
        originalWordCount: pipeline.originalWordCount,
        cleanedTokenCount: pipeline.cleanedTokens.length,
        cleanedSample: pipeline.cleanedTokens.slice(0, 18),
        stemmedSample: pipeline.stemmedTokens.slice(0, 18),
        bigramSample: pipeline.bigrams.slice(0, 12),
        stylometry: st,
      },
      analyzedAt: new Date().toISOString(),
    };
  }
}

function evaluateSplit(trainSet: LabeledArticle[], testSet: LabeledArticle[]) {
  const evalModel = new LinearSvmTfidfModel();
  evalModel.fit(trainSet, { lambda: 0.008, epochs: 28, seed: 42 });

  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;

  for (const doc of testSet) {
    const { margin } = evalModel.scoreText(doc.text);
    const pred: Label = margin >= 0 ? 'FAKE' : 'REAL';
    if (doc.label === 'FAKE' && pred === 'FAKE') tp++;
    else if (doc.label === 'REAL' && pred === 'REAL') tn++;
    else if (doc.label === 'REAL' && pred === 'FAKE') fp++;
    else fn++;
  }

  const total = tp + tn + fp + fn;
  const accuracy = total > 0 ? (tp + tn) / total : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return { accuracy, precision, recall, f1, confusionMatrix: { tp, tn, fp, fn } };
}

function computeStratifiedSplit(articles: LabeledArticle[], testRatio = 0.2) {
  const reals = deterministicShuffle(
    articles.filter((a) => a.label === 'REAL'),
    101
  );
  const fakes = deterministicShuffle(
    articles.filter((a) => a.label === 'FAKE'),
    202
  );

  const realTestCount = Math.round(reals.length * testRatio);
  const fakeTestCount = Math.round(fakes.length * testRatio);

  const testSet = [...reals.slice(0, realTestCount), ...fakes.slice(0, fakeTestCount)];
  const trainSet = [...reals.slice(realTestCount), ...fakes.slice(fakeTestCount)];

  return { trainSet, testSet };
}

function computeKFoldCv(articles: LabeledArticle[], k = 5): number {
  const reals = deterministicShuffle(
    articles.filter((a) => a.label === 'REAL'),
    303
  );
  const fakes = deterministicShuffle(
    articles.filter((a) => a.label === 'FAKE'),
    404
  );

  let sumAcc = 0;
  for (let fold = 0; fold < k; fold++) {
    const testSet: LabeledArticle[] = [];
    const trainSet: LabeledArticle[] = [];

    reals.forEach((doc, idx) => (idx % k === fold ? testSet.push(doc) : trainSet.push(doc)));
    fakes.forEach((doc, idx) => (idx % k === fold ? testSet.push(doc) : trainSet.push(doc)));

    const res = evaluateSplit(trainSet, testSet);
    sumAcc += res.accuracy;
  }
  return sumAcc / k;
}

class MisinfoPulseEngine {
  private productionModel: LinearSvmTfidfModel;
  private metrics: ModelMetrics;

  constructor() {
    // 1. Honest held-out evaluation on stratified 80/20 split
    const { trainSet, testSet } = computeStratifiedSplit(TRAINING_CORPUS, 0.2);
    const holdout = evaluateSplit(trainSet, testSet);
    const cvAccuracy = computeKFoldCv(TRAINING_CORPUS, 5);

    // 2. Fit final inference model on the full labeled corpus for maximum vocabulary coverage
    this.productionModel = new LinearSvmTfidfModel();
    this.productionModel.fit(TRAINING_CORPUS, { lambda: 0.008, epochs: 28, seed: 42 });

    const realCount = TRAINING_CORPUS.filter((a) => a.label === 'REAL').length;
    const fakeCount = TRAINING_CORPUS.filter((a) => a.label === 'FAKE').length;

    this.metrics = {
      algorithm: 'Linear Support Vector Machine (L2-Regularized Hinge Loss)',
      vectorizer: 'TF-IDF (Sublinear TF, Smoothed IDF, Unigrams + Bigrams + Stylometry)',
      datasetSize: TRAINING_CORPUS.length,
      trainSize: trainSet.length,
      testSize: testSet.length,
      realCount,
      fakeCount,
      vocabularySize: this.productionModel.getVocabSize(),
      accuracy: Number((holdout.accuracy * 100).toFixed(1)),
      precision: Number((holdout.precision * 100).toFixed(1)),
      recall: Number((holdout.recall * 100).toFixed(1)),
      f1Score: Number((holdout.f1 * 100).toFixed(1)),
      crossValidationAccuracy: Number((cvAccuracy * 100).toFixed(1)),
      confusionMatrix: holdout.confusionMatrix,
      topFakeTerms: this.productionModel.getTopTerms('FAKE', 10),
      topRealTerms: this.productionModel.getTopTerms('REAL', 10),
      trainedAt: new Date().toISOString(),
      evaluationNote:
        'Computed on a curated 220-article balanced benchmark corpus using a stratified 80/20 holdout split and 5-fold cross-validation. Real-world news accuracy requires ongoing retraining on verified external datasets (e.g., LIAR, FakeNewsNet, or ISOT).',
    };
  }

  analyze(text: string): PredictionResult {
    return this.productionModel.explainPrediction(text);
  }

  getMetrics(): ModelMetrics {
    return this.metrics;
  }
}

export const misinfoEngine = new MisinfoPulseEngine();
