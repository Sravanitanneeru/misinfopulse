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

export interface NlpPipelineResult {
  originalWordCount: number;
  cleanedTokens: string[];
  stemmedTokens: string[];
  bigrams: string[];
  features: string[];
  stylometry: StylometricFeatures;
}

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'doing', 'done', 'down', 'during',
  'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having',
  'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more',
  'most', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once',
  'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
  'same', 'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the',
  'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they',
  'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very',
  'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who',
  'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'yourself',
  'yourselves', 'about', 'above', 'after', 'again', 'against', 'all', 'also',
  'am', 'any', 'because', 'before', 'below', 'between', 'both', 'may', 'might',
  'must', 'now', 'shall', 'still', 'via', 'yet',
]);

const SENSATIONAL_CUES = [
  'shocking', 'breaking', 'bombshell', 'secret', 'exposed', 'miracle',
  'doctors hate', 'they dont want', 'mainstream media', 'cover up', 'cover-up',
  'hoax', 'scam', 'instant cure', 'guaranteed', 'banned', 'censored', 'leaked',
  'unbelievable', 'mind blowing', 'must watch', 'share before', 'deleted',
  'big pharma', 'deep state', 'urgent warning', 'wake up', 'proof', 'furious',
  'destroys', 'panic', 'explosive', '100% proven', 'overnight', 'conspiracy',
  'hidden truth', 'secretly', 'suppressed', 'alarming', 'viral', 'whistleblower',
  'illuminati', 'rigged', 'stolen', 'total collapse', 'mandatory chip',
];

const ATTRIBUTION_CUES = [
  'according to', 'reported', 'announced', 'published', 'statement', 'researchers',
  'university', 'ministry', 'department', 'journal', 'study', 'data shows',
  'officials', 'spokesperson', 'conference', 'peer-reviewed', 'findings',
  'survey', 'commission', 'committee', 'quarterly', 'annual report', 'analysis',
  'reuters', 'associated press', 'economists', 'scientists', 'agency', 'court',
  'preliminary', 'estimated', 'projected', 'confirmed', 'policy', 'legislation',
  'spokeswoman', 'director', 'institute', 'hospital', 'clinic', 'review',
];

/**
 * Lightweight deterministic Porter-inspired suffix stemmer.
 * Keeps stems human-readable so feature weights stay interpretable.
 */
export function stemWord(word: string): string {
  if (word.length <= 3) return word;
  let w = word;

  if (w.endsWith('ies') && w.length > 4) {
    w = w.slice(0, -3) + 'y';
  } else if (w.endsWith('sses')) {
    w = w.slice(0, -2);
  } else if (w.endsWith('ing') && w.length > 5) {
    w = w.slice(0, -3);
  } else if (w.endsWith('ed') && w.length > 4) {
    w = w.slice(0, -2);
  } else if (w.endsWith('ly') && w.length > 4) {
    w = w.slice(0, -2);
  } else if (w.endsWith('ment') && w.length > 6) {
    w = w.slice(0, -4);
  } else if (w.endsWith('ness') && w.length > 6) {
    w = w.slice(0, -4);
  } else if (w.endsWith('tion') && w.length > 6) {
    w = w.slice(0, -3) + 'e';
  } else if (w.endsWith('es') && w.length > 4 && /(s|x|z|ch|sh)es$/.test(w)) {
    w = w.slice(0, -2);
  } else if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) {
    w = w.slice(0, -1);
  }

  return w;
}

export function extractStylometry(rawText: string): StylometricFeatures {
  const lettersOnly = rawText.replace(/[^a-zA-Z]/g, '');
  const upperLetters = rawText.replace(/[^A-Z]/g, '');
  const uppercaseRatio = lettersOnly.length > 0 ? upperLetters.length / lettersOnly.length : 0;

  const rawWords = rawText.match(/[A-Za-z]+/g) || [];
  const allCapsWordCount = rawWords.filter((w) => w.length >= 3 && w === w.toUpperCase()).length;
  const avgWordLength =
    rawWords.length > 0
      ? rawWords.reduce((sum, w) => sum + w.length, 0) / rawWords.length
      : 0;

  const exclamationCount = (rawText.match(/!/g) || []).length;
  const questionCount = (rawText.match(/\?/g) || []).length;
  const quoteCount = (rawText.match(/["“”]/g) || []).length;
  const digitCount = (rawText.match(/\d/g) || []).length;
  const digitDensity = rawText.length > 0 ? digitCount / rawText.length : 0;

  const normalized = rawText.toLowerCase().replace(/['’]/g, '');
  const sensationalMatches = SENSATIONAL_CUES.filter((cue) => normalized.includes(cue));
  const attributionMatches = ATTRIBUTION_CUES.filter((cue) => normalized.includes(cue));

  const urgencySignal =
    exclamationCount >= 2 ||
    allCapsWordCount >= 2 ||
    /share (this )?before|act now|forward to everyone|wake up/i.test(rawText);

  return {
    exclamationCount,
    questionCount,
    uppercaseRatio: Number(uppercaseRatio.toFixed(4)),
    allCapsWordCount,
    digitDensity: Number(digitDensity.toFixed(4)),
    quoteCount,
    avgWordLength: Number(avgWordLength.toFixed(2)),
    sensationalHitCount: sensationalMatches.length,
    attributionHitCount: attributionMatches.length,
    sensationalMatches,
    attributionMatches,
    urgencySignal,
  };
}

export function runNlpPipeline(rawText: string): NlpPipelineResult {
  const stylometry = extractStylometry(rawText);

  // Strip HTML tags, URLs, mentions, and emails
  const stripped = rawText
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+|www\.\S+/gi, ' ')
    .replace(/\S+@\S+\.\S+/g, ' ')
    .replace(/[@#]\w+/g, ' ');

  // Expand common contractions before punctuation stripping
  const expanded = stripped
    .toLowerCase()
    .replace(/['’]/g, "'")
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bisn't\b/g, 'is not')
    .replace(/\baren't\b/g, 'are not')
    .replace(/\bdoesn't\b/g, 'does not')
    .replace(/\bdidn't\b/g, 'did not');

  const rawTokens = expanded
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !/^\d+$/.test(tok));

  const originalWordCount = (rawText.trim().match(/\S+/g) || []).length;

  const cleanedTokens = rawTokens.filter((tok) => !STOPWORDS.has(tok) && tok.length >= 2);
  const stemmedTokens = cleanedTokens.map(stemWord);

  const bigrams: string[] = [];
  for (let i = 0; i < stemmedTokens.length - 1; i++) {
    bigrams.push(`${stemmedTokens[i]} ${stemmedTokens[i + 1]}`);
  }

  // Augment token features with discretized stylometric signal tokens
  const styloTokens: string[] = [];
  if (stylometry.exclamationCount >= 1) styloTokens.push('__sig_exclaim__');
  if (stylometry.exclamationCount >= 3) styloTokens.push('__sig_multi_exclaim__');
  if (stylometry.allCapsWordCount >= 2) styloTokens.push('__sig_all_caps__');
  if (stylometry.urgencySignal) styloTokens.push('__sig_urgency__');
  if (stylometry.sensationalHitCount >= 1) styloTokens.push('__sig_sensational__');
  if (stylometry.sensationalHitCount >= 2) styloTokens.push('__sig_heavy_sensational__');
  if (stylometry.attributionHitCount >= 1) styloTokens.push('__sig_attribution__');
  if (stylometry.attributionHitCount >= 2) styloTokens.push('__sig_strong_attribution__');
  if (stylometry.quoteCount >= 2) styloTokens.push('__sig_quotes__');
  if (stylometry.digitDensity >= 0.015) styloTokens.push('__sig_stats__');

  return {
    originalWordCount,
    cleanedTokens,
    stemmedTokens,
    bigrams,
    features: [...stemmedTokens, ...bigrams, ...styloTokens],
    stylometry,
  };
}
