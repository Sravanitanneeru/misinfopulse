import { TRAINING_CORPUS, type Label, type LabeledArticle } from './dataset.ts';
import { runNlpPipeline, type StylometricFeatures } from './nlp.ts';
import { computeClaimSimilarity } from './sectorAndSentiment.ts';

interface SparseVector {
  indices: number[];
  values: number[];
}

export interface ModelPredictionSummary {
  id: 'svm' | 'logreg' | 'rf';
  name: string;
  features: string;
  prediction: Label;
  confidence: number;
  fakeProbability: number;
  holdoutAccuracy: number;
}

export interface EnsembleAnalysisResult {
  prediction: Label;
  predictionLabel: 'Potentially Fake' | 'Likely Real';
  confidence: number;
  fakeProbability: number;
  realProbability: number;
  models: ModelPredictionSummary[];
  corpusMatch: {
    matched: boolean;
    similarity: number;
    matchedLabel: Label | null;
    matchedTopic: string | null;
    matchedSnippet: string | null;
  };
}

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

function shuffleDeterministic<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function sigmoid(z: number): number {
  const clamped = Math.max(-20, Math.min(20, z));
  return 1 / (1 + Math.exp(-clamped));
}

function splitStratified(articles: LabeledArticle[], testRatio = 0.2) {
  const reals = shuffleDeterministic(
    articles.filter((a) => a.label === 'REAL'),
    501
  );
  const fakes = shuffleDeterministic(
    articles.filter((a) => a.label === 'FAKE'),
    602
  );
  const rTest = Math.round(reals.length * testRatio);
  const fTest = Math.round(fakes.length * testRatio);
  return {
    testSet: [...reals.slice(0, rTest), ...fakes.slice(0, fTest)],
    trainSet: [...reals.slice(rTest), ...fakes.slice(fTest)],
  };
}

/**
 * Shared TF-IDF vectorizer matching sublinear TF + smoothed IDF used across models.
 */
class SharedTfidfVectorizer {
  vocab = new Map<string, number>();
  idf: number[] = [];

  fit(articles: LabeledArticle[]) {
    const df = new Map<string, number>();
    const N = articles.length;
    for (const doc of articles) {
      const seen = new Set(runNlpPipeline(doc.text).features);
      for (const tok of seen) df.set(tok, (df.get(tok) || 0) + 1);
    }
    this.vocab.clear();
    this.idf = [];
    for (const term of Array.from(df.keys()).sort()) {
      const count = df.get(term) || 0;
      const isSignal = term.startsWith('__sig_');
      const isBigram = term.includes(' ');
      if (isSignal || !isBigram || count >= 2) {
        this.vocab.set(term, this.idf.length);
        this.idf.push(Math.log((1 + N) / (1 + count)) + 1);
      }
    }
  }

  transform(features: string[]): SparseVector {
    const counts = new Map<number, number>();
    for (const tok of features) {
      const idx = this.vocab.get(tok);
      if (idx !== undefined) counts.set(idx, (counts.get(idx) || 0) + 1);
    }
    const indices: number[] = [];
    const values: number[] = [];
    let normSq = 0;
    for (const [idx, tf] of counts.entries()) {
      const v = (1 + Math.log(tf)) * this.idf[idx];
      indices.push(idx);
      values.push(v);
      normSq += v * v;
    }
    if (normSq > 0) {
      const norm = Math.sqrt(normSq);
      for (let i = 0; i < values.length; i++) values[i] /= norm;
    }
    return { indices, values };
  }
}

/**
 * L2-regularized TF-IDF + Logistic Regression trained via deterministic SGD.
 */
class LogisticRegressionTfidf {
  private vectorizer = new SharedTfidfVectorizer();
  private weights: number[] = [];
  private bias = 0;

  fit(articles: LabeledArticle[], epochs = 32, lr = 1.4, l2 = 0.0025) {
    this.vectorizer.fit(articles);
    const dim = this.vectorizer.idf.length;
    this.weights = new Array(dim).fill(0);
    this.bias = 0;

    const samples = articles.map((doc) => ({
      y: doc.label === 'FAKE' ? 1 : 0,
      vec: this.vectorizer.transform(runNlpPipeline(doc.text).features),
    }));

    for (let ep = 0; ep < epochs; ep++) {
      const stepLr = lr / (1 + ep * 0.06);
      const shuffled = shuffleDeterministic(samples, 91 + ep * 13);
      for (const s of shuffled) {
        let z = this.bias;
        for (let i = 0; i < s.vec.indices.length; i++) {
          z += this.weights[s.vec.indices[i]] * s.vec.values[i];
        }
        const err = sigmoid(z) - s.y;
        const decay = 1 - stepLr * l2;
        if (decay > 0) {
          for (let i = 0; i < dim; i++) this.weights[i] *= decay;
        }
        for (let i = 0; i < s.vec.indices.length; i++) {
          this.weights[s.vec.indices[i]] -= stepLr * err * s.vec.values[i];
        }
        this.bias -= stepLr * err * 0.6;
      }
    }
  }

  predictFakeProbability(text: string): number {
    const vec = this.vectorizer.transform(runNlpPipeline(text).features);
    let z = this.bias;
    for (let i = 0; i < vec.indices.length; i++) {
      z += this.weights[vec.indices[i]] * vec.values[i];
    }
    return sigmoid(z);
  }
}

interface TreeNode {
  featureIdx?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
  leafProb?: number; // probability of FAKE
}

const STYLOMETRY_NAMES = [
  'exclamations',
  'questions',
  'uppercaseRatio',
  'allCapsWords',
  'digitDensity',
  'quotes',
  'avgWordLen',
  'sensationalHits',
  'attributionHits',
  'urgency',
] as const;

function extractStylometryArray(st: StylometricFeatures): number[] {
  return [
    st.exclamationCount,
    st.questionCount,
    st.uppercaseRatio,
    st.allCapsWordCount,
    st.digitDensity,
    st.quoteCount,
    st.avgWordLength,
    st.sensationalHitCount,
    st.attributionHitCount,
    st.urgencySignal ? 1 : 0,
  ];
}

/**
 * Lightweight genuine Random Forest classifier (bagged decision trees with
 * random feature subsampling) over TF-IDF top discriminative terms + stylometry.
 */
class RandomForestClassifier {
  private vectorizer = new SharedTfidfVectorizer();
  private topTermIndices: number[] = [];
  private trees: TreeNode[] = [];
  private numTrees = 27;

  private toDenseFeatures(text: string): number[] {
    const p = runNlpPipeline(text);
    const vec = this.vectorizer.transform(p.features);
    const valMap = new Map<number, number>();
    for (let i = 0; i < vec.indices.length; i++) {
      valMap.set(vec.indices[i], vec.values[i]);
    }
    const termVals = this.topTermIndices.map((idx) => valMap.get(idx) || 0);
    return [...extractStylometryArray(p.stylometry), ...termVals];
  }

  private gini(ys: number[]): number {
    if (ys.length === 0) return 0;
    let fake = 0;
    for (const y of ys) fake += y;
    const p = fake / ys.length;
    return 1 - (p * p + (1 - p) * (1 - p));
  }

  private buildTree(
    rows: Array<{ x: number[]; y: number }>,
    depth: number,
    maxDepth: number,
    rand: () => number
  ): TreeNode {
    if (rows.length === 0) return { leafProb: 0.5 };
    const fakeSum = rows.reduce((s, r) => s + r.y, 0);
    const prob = fakeSum / rows.length;
    if (depth >= maxDepth || rows.length <= 5 || prob === 0 || prob === 1) {
      return { leafProb: prob };
    }

    const totalFeats = rows[0].x.length;
    const mTry = Math.max(4, Math.floor(Math.sqrt(totalFeats)));
    const featCandidates: number[] = [];
    // Always consider a couple of stylometric features + random TF-IDF features
    for (let i = 0; i < Math.min(STYLOMETRY_NAMES.length, 3); i++) {
      featCandidates.push(Math.floor(rand() * STYLOMETRY_NAMES.length));
    }
    while (featCandidates.length < mTry + 2) {
      featCandidates.push(Math.floor(rand() * totalFeats));
    }

    const parentGini = this.gini(rows.map((r) => r.y));
    let bestGain = 0;
    let bestFeat = -1;
    let bestThresh = 0;
    let bestLeft: Array<{ x: number[]; y: number }> = [];
    let bestRight: Array<{ x: number[]; y: number }> = [];

    for (const f of new Set(featCandidates)) {
      const vals = Array.from(new Set(rows.map((r) => r.x[f]))).sort((a, b) => a - b);
      if (vals.length < 2) continue;

      const step = Math.max(1, Math.floor(vals.length / 6));
      for (let i = 0; i < vals.length - 1; i += step) {
        const thresh = (vals[i] + vals[i + 1]) / 2;
        const left: Array<{ x: number[]; y: number }> = [];
        const right: Array<{ x: number[]; y: number }> = [];
        for (const r of rows) {
          if (r.x[f] <= thresh) left.push(r);
          else right.push(r);
        }
        if (left.length < 2 || right.length < 2) continue;
        const weightedGini =
          (left.length / rows.length) * this.gini(left.map((r) => r.y)) +
          (right.length / rows.length) * this.gini(right.map((r) => r.y));
        const gain = parentGini - weightedGini;
        if (gain > bestGain) {
          bestGain = gain;
          bestFeat = f;
          bestThresh = thresh;
          bestLeft = left;
          bestRight = right;
        }
      }
    }

    if (bestFeat === -1 || bestGain <= 0.002) {
      return { leafProb: prob };
    }

    return {
      featureIdx: bestFeat,
      threshold: bestThresh,
      left: this.buildTree(bestLeft, depth + 1, maxDepth, rand),
      right: this.buildTree(bestRight, depth + 1, maxDepth, rand),
    };
  }

  private evalTree(node: TreeNode, x: number[]): number {
    if (node.leafProb !== undefined || node.featureIdx === undefined || node.threshold === undefined) {
      return node.leafProb ?? 0.5;
    }
    return x[node.featureIdx] <= node.threshold
      ? this.evalTree(node.left!, x)
      : this.evalTree(node.right!, x);
  }

  fit(articles: LabeledArticle[], seed = 777) {
    this.vectorizer.fit(articles);
    const dim = this.vectorizer.idf.length;

    // Select top 48 TF-IDF features by mean-class difference for crisp tree splits
    const fakeSums = new Array(dim).fill(0);
    const realSums = new Array(dim).fill(0);
    let fakeCount = 0;
    let realCount = 0;

    for (const doc of articles) {
      const vec = this.vectorizer.transform(runNlpPipeline(doc.text).features);
      if (doc.label === 'FAKE') {
        fakeCount++;
        for (let i = 0; i < vec.indices.length; i++) fakeSums[vec.indices[i]] += vec.values[i];
      } else {
        realCount++;
        for (let i = 0; i < vec.indices.length; i++) realSums[vec.indices[i]] += vec.values[i];
      }
    }

    this.topTermIndices = Array.from({ length: dim }, (_, idx) => ({
      idx,
      score: Math.abs(
        fakeSums[idx] / Math.max(1, fakeCount) - realSums[idx] / Math.max(1, realCount)
      ),
    }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 48)
      .map((entry) => entry.idx);

    const dataset = articles.map((doc) => ({
      x: this.toDenseFeatures(doc.text),
      y: doc.label === 'FAKE' ? 1 : 0,
    }));

    const rand = mulberry32(seed);
    this.trees = [];
    for (let t = 0; t < this.numTrees; t++) {
      const bootstrap: Array<{ x: number[]; y: number }> = [];
      for (let i = 0; i < dataset.length; i++) {
        bootstrap.push(dataset[Math.floor(rand() * dataset.length)]);
      }
      this.trees.push(this.buildTree(bootstrap, 0, 5, rand));
    }
  }

  predictFakeProbability(text: string): number {
    const x = this.toDenseFeatures(text);
    let sum = 0;
    for (const tree of this.trees) sum += this.evalTree(tree, x);
    return this.trees.length > 0 ? sum / this.trees.length : 0.5;
  }
}

class EnsembleEngine {
  private logReg = new LogisticRegressionTfidf();
  private randomForest = new RandomForestClassifier();
  public logRegAccuracy = 0;
  public randomForestAccuracy = 0;

  constructor() {
    const { trainSet, testSet } = splitStratified(TRAINING_CORPUS, 0.2);

    // Held-out evaluation for Logistic Regression
    const lrEval = new LogisticRegressionTfidf();
    lrEval.fit(trainSet);
    let lrCorrect = 0;
    for (const d of testSet) {
      const pred: Label = lrEval.predictFakeProbability(d.text) >= 0.5 ? 'FAKE' : 'REAL';
      if (pred === d.label) lrCorrect++;
    }
    this.logRegAccuracy = Number(((lrCorrect / Math.max(1, testSet.length)) * 100).toFixed(1));

    // Held-out evaluation for Random Forest
    const rfEval = new RandomForestClassifier();
    rfEval.fit(trainSet);
    let rfCorrect = 0;
    for (const d of testSet) {
      const pred: Label = rfEval.predictFakeProbability(d.text) >= 0.5 ? 'FAKE' : 'REAL';
      if (pred === d.label) rfCorrect++;
    }
    this.randomForestAccuracy = Number(((rfCorrect / Math.max(1, testSet.length)) * 100).toFixed(1));

    // Production models trained on full labeled corpus
    this.logReg.fit(TRAINING_CORPUS);
    this.randomForest.fit(TRAINING_CORPUS);
  }

  private findCorpusMatch(text: string): EnsembleAnalysisResult['corpusMatch'] {
    let bestSim = 0;
    let bestDoc: LabeledArticle | null = null;
    for (const doc of TRAINING_CORPUS) {
      const sim = computeClaimSimilarity(text, doc.text);
      if (sim > bestSim) {
        bestSim = sim;
        bestDoc = doc;
      }
    }
    if (bestDoc && bestSim >= 28) {
      return {
        matched: true,
        similarity: bestSim,
        matchedLabel: bestDoc.label,
        matchedTopic: bestDoc.topic,
        matchedSnippet: bestDoc.text.slice(0, 140),
      };
    }
    return {
      matched: false,
      similarity: bestSim,
      matchedLabel: null,
      matchedTopic: null,
      matchedSnippet: null,
    };
  }

  analyze(
    text: string,
    svm: { prediction: Label; fakeProbability: number; holdoutAccuracy: number }
  ): EnsembleAnalysisResult {
    const svmFakeProb = Math.max(0, Math.min(1, svm.fakeProbability / 100));
    const lrFakeProb = this.logReg.predictFakeProbability(text);
    const rfFakeProb = this.randomForest.predictFakeProbability(text);

    const models: ModelPredictionSummary[] = [
      {
        id: 'svm',
        name: 'Linear SVM',
        features: 'TF-IDF (Unigrams + Bigrams + Stylometry)',
        prediction: svmFakeProb >= 0.5 ? 'FAKE' : 'REAL',
        confidence: Number(
          ((svmFakeProb >= 0.5 ? svmFakeProb : 1 - svmFakeProb) * 100).toFixed(1)
        ),
        fakeProbability: Number((svmFakeProb * 100).toFixed(1)),
        holdoutAccuracy: svm.holdoutAccuracy,
      },
      {
        id: 'logreg',
        name: 'Logistic Regression',
        features: 'TF-IDF + L2 Sigmoid Probability',
        prediction: lrFakeProb >= 0.5 ? 'FAKE' : 'REAL',
        confidence: Number(
          ((lrFakeProb >= 0.5 ? lrFakeProb : 1 - lrFakeProb) * 100).toFixed(1)
        ),
        fakeProbability: Number((lrFakeProb * 100).toFixed(1)),
        holdoutAccuracy: this.logRegAccuracy,
      },
      {
        id: 'rf',
        name: 'Random Forest',
        features: '27 Bagged Trees (TF-IDF + Stylometry)',
        prediction: rfFakeProb >= 0.5 ? 'FAKE' : 'REAL',
        confidence: Number(
          ((rfFakeProb >= 0.5 ? rfFakeProb : 1 - rfFakeProb) * 100).toFixed(1)
        ),
        fakeProbability: Number((rfFakeProb * 100).toFixed(1)),
        holdoutAccuracy: this.randomForestAccuracy,
      },
    ];

    const ensembleFakeProb = svmFakeProb * 0.35 + lrFakeProb * 0.35 + rfFakeProb * 0.30;
    const prediction: Label = ensembleFakeProb >= 0.5 ? 'FAKE' : 'REAL';
    const rawConf = prediction === 'FAKE' ? ensembleFakeProb : 1 - ensembleFakeProb;

    return {
      prediction,
      predictionLabel: prediction === 'FAKE' ? 'Potentially Fake' : 'Likely Real',
      confidence: Number((rawConf * 100).toFixed(1)),
      fakeProbability: Number((ensembleFakeProb * 100).toFixed(1)),
      realProbability: Number(((1 - ensembleFakeProb) * 100).toFixed(1)),
      models,
      corpusMatch: this.findCorpusMatch(text),
    };
  }
}

export const ensembleEngine = new EnsembleEngine();
