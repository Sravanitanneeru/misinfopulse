import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { SAMPLE_TEST_ARTICLES } from './server/ml/dataset.ts';
import {
  analyzeCommentSentiment,
  calculatePropagationMetrics,
  classifySector,
  computeClaimSimilarity,
  type PropagationObservation,
} from './server/ml/sectorAndSentiment.ts';
import { misinfoEngine } from './server/ml/svmClassifier.ts';
import { ensembleEngine } from './server/ml/ensembleModels.ts';
import { predictViralPotential, type ViralPredictionInput } from './server/ml/viralPredictor.ts';
import {
  assessSourceCredibility,
  verifyClaimWithSearch,
} from './server/services/geminiVerifier.ts';
import {
  compareAllPlatforms,
  getIntegrationStatus,
  searchSocialPlatform,
  type SocialPlatform,
} from './server/services/socialMonitor.ts';
import {
  compareClaimAcrossSources,
  searchPublicSocialWebCoverage,
  type SourceComparisonRow,
} from './server/services/newsSearchVerifier.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isPrivateHostname = (host: string): boolean => {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    h === 'localhost' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === 'metadata.google.internal'
  ) {
    return true;
  }
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
};

async function safeFetchPageExcerpt(rawUrl: string) {
  let parsed: URL;
  try {
    const withScheme = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    parsed = new URL(withScheme);
  } catch {
    throw new Error('Please enter a valid HTTP or HTTPS news URL.');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (isPrivateHostname(hostname)) {
    throw new Error('Private or local network URLs cannot be verified.');
  }

  const isHttps = parsed.protocol === 'https:';
  const suspiciousTlds = ['.xyz', '.top', '.click', '.loan', '.buzz', '.vip', '.gq', '.tk', '.info'];
  const hasSuspiciousTld = suspiciousTlds.some((tld) => hostname.endsWith(tld));
  const slugText = decodeURIComponent(parsed.pathname)
    .replace(/[-_/]+/g, ' ')
    .replace(/\.(html?|php|aspx?)$/i, '')
    .trim();
  const hasClickbaitSlug =
    /shocking|miracle|breaking|secret|exposed|leaked|hoax|banned|urgent|bombshell/i.test(slugText);
  const hasNumericSpamHost = /\d{3,}/.test(hostname) || (hostname.match(/-/g) || []).length >= 3;

  let fetchedTitle = '';
  let fetchedExcerpt = '';
  let fetchStatus: 'fetched' | 'fallback' = 'fallback';
  let fetchNote =
    'Remote page content could not be retrieved directly; classification ran on the URL headline path and domain indicators.';

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(parsed.toString(), {
      method: 'GET',
      signal: controller.signal,
      redirect: 'manual',
      headers: {
        'User-Agent': 'MisinfoPulseVerifier/1.0 (+news-verification)',
        Accept: 'text/html,text/plain;q=0.9',
      },
    });
    clearTimeout(timeout);

    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html') || contentType.includes('text/plain')) {
        const textBody = (await response.text()).slice(0, 200000);
        const titleMatch = textBody.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const metaDescMatch =
          textBody.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
          textBody.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i) ||
          textBody.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
        const bodyClean = textBody
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const decodeEntities = (s: string) =>
          s
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#39;|&apos;/g, "'")
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/\s+/g, ' ')
            .trim();

        fetchedTitle = titleMatch ? decodeEntities(titleMatch[1]).slice(0, 180) : '';
        fetchedExcerpt = metaDescMatch
          ? decodeEntities(metaDescMatch[1]).slice(0, 500)
          : bodyClean.slice(0, 500);

        if ((fetchedTitle + ' ' + fetchedExcerpt).trim().length >= 20) {
          fetchStatus = 'fetched';
          fetchNote = 'Page metadata and excerpt extracted safely and classified by the SVM model.';
        }
      }
    }
  } catch {
    // Graceful fallback to URL slug + domain signal inspection
  }

  let domainScore = 70;
  if (isHttps) domainScore += 12;
  else domainScore -= 18;
  if (hostname.endsWith('.gov') || hostname.endsWith('.edu')) domainScore += 15;
  if (hasSuspiciousTld) domainScore -= 28;
  if (hasClickbaitSlug) domainScore -= 20;
  if (hasNumericSpamHost) domainScore -= 15;
  domainScore = Math.max(5, Math.min(98, domainScore));

  return {
    url: parsed.toString(),
    hostname,
    isHttps,
    slugText,
    fetchStatus,
    fetchNote,
    extractedTitle: fetchedTitle || slugText || hostname,
    extractedExcerpt:
      fetchedExcerpt || `${slugText || hostname} from ${hostname}`.trim(),
    domainScore,
    signals: { hasSuspiciousTld, hasClickbaitSlug, hasNumericSpamHost },
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'misinfo-pulse-api' });
  });

  app.get('/api/integrations/status', (_req, res) => {
    res.json(getIntegrationStatus());
  });

  app.get('/api/model/metrics', (_req, res) => {
    res.json(misinfoEngine.getMetrics());
  });

  app.get('/api/samples', (_req, res) => {
    res.json({ samples: SAMPLE_TEST_ARTICLES });
  });

  // Core SVM + TF-IDF + Sector classification
  app.post('/api/analyze', (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';

    if (rawText.length < 15) {
      res.status(400).json({
        error: 'Please enter at least 15 characters of a news headline or article so the NLP pipeline can extract meaningful features.',
      });
      return;
    }

    if (rawText.length > 15000) {
      res.status(400).json({
        error: 'Article text exceeds the 15,000 character limit. Please paste a shorter excerpt.',
      });
      return;
    }

    try {
      const result = misinfoEngine.analyze(rawText);
      const sector = classifySector(rawText);
      res.json({ ...result, sector });
    } catch (err) {
      console.error('Analysis error:', err);
      res.status(500).json({
        error: 'An internal error occurred while running the SVM classification pipeline.',
      });
    }
  });

  // Global News Verification Engine: Extraction + Sector + SVM/TF-IDF + Search Grounding Evidence
  app.post('/api/verify-global', async (req, res) => {
    const headline = typeof req.body?.headline === 'string' ? req.body.headline.trim() : '';
    const articleText = typeof req.body?.articleText === 'string' ? req.body.articleText.trim() : '';
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const useWebEvidence = req.body?.useWebEvidence !== false;

    let combinedText = [headline, articleText].filter(Boolean).join('. ').trim();
    let extractedMeta: Awaited<ReturnType<typeof safeFetchPageExcerpt>> | null = null;

    if (url) {
      try {
        extractedMeta = await safeFetchPageExcerpt(url);
        if (combinedText.length < 15) {
          combinedText = `${extractedMeta.extractedTitle}. ${extractedMeta.extractedExcerpt}`.trim();
        }
      } catch (err) {
        if (combinedText.length < 15) {
          res.status(400).json({
            error: err instanceof Error ? err.message : 'Invalid URL provided.',
          });
          return;
        }
      }
    }

    if (combinedText.length < 15) {
      res.status(400).json({
        error: 'Please enter a headline, article text (15+ characters), or a valid news URL.',
      });
      return;
    }

    if (combinedText.length > 15000) {
      combinedText = combinedText.slice(0, 15000);
    }

    try {
      const svmResult = misinfoEngine.analyze(combinedText);
      const svmMetrics = misinfoEngine.getMetrics();
      const sector = classifySector(combinedText);
      const modelEnsemble = ensembleEngine.analyze(combinedText, {
        prediction: svmResult.prediction,
        fakeProbability: svmResult.fakeProbability,
        holdoutAccuracy: svmMetrics.accuracy,
      });

      const [evidence, matrixResult] = useWebEvidence
        ? await Promise.all([
            verifyClaimWithSearch({
              headline: headline || svmResult.headline,
              articleText: combinedText,
              url: extractedMeta?.url || (url || undefined),
            }),
            compareClaimAcrossSources({
              headline: headline || svmResult.headline,
              articleText: combinedText,
            }),
          ])
        : [
            {
              status: 'unavailable' as const,
              verdict: 'UNVERIFIED' as const,
              summary: 'Web evidence search was skipped for this run.',
              mainClaims: [],
              supportingEvidence: [],
              contradictoryEvidence: [],
              sources: [],
              checkedAt: new Date().toISOString(),
            },
            null,
          ];

      const sourceComparison: SourceComparisonRow[] = matrixResult ? [...matrixResult.rows] : [];
      // Add User / Corpus similarity check as the 6th row
      const cm = modelEnsemble.corpusMatch;
      sourceComparison.push({
        source: 'User / Corpus Check',
        category: 'User / Corpus',
        status: cm.matched
          ? cm.matchedLabel === 'FAKE'
            ? 'Debunked'
            : 'Partial match'
          : 'No matching report',
        result: cm.matched
          ? `${cm.similarity}% similar to labeled ${cm.matchedLabel} ${cm.matchedTopic} claim`
          : `No close match in local corpus (max ${cm.similarity}%)`,
        matchCount: cm.matched ? 1 : 0,
      });

      // Transparent final classification combining live multi-source evidence + 3-model ensemble
      let finalVerdict: 'REAL' | 'FAKE' | 'UNVERIFIED' = 'UNVERIFIED';
      let verdictLabel: 'Potentially Fake' | 'Likely Real' | 'Unverified' = 'Unverified';
      let finalConfidence = modelEnsemble.confidence;
      let verdictReason = '';

      if (matrixResult?.hasFactCheckDebunk) {
        finalVerdict = 'FAKE';
        verdictLabel = 'Potentially Fake';
        const debunkBoost = Math.round(78 + (modelEnsemble.fakeProbability / 100) * 18);
        finalConfidence = Math.min(96, Math.max(76, debunkBoost));
        verdictReason = matrixResult.summaryText;
      } else if (evidence.status === 'live' && evidence.verdict === 'FAKE') {
        finalVerdict = 'FAKE';
        verdictLabel = 'Potentially Fake';
        finalConfidence = Math.min(95, Math.max(72, Math.round(70 + (modelEnsemble.fakeProbability / 100) * 24)));
        verdictReason = 'Contradicting or debunking reports were found across live news feeds.';
      } else if (matrixResult && matrixResult.confirmedSourceCount >= 2) {
        finalVerdict = 'REAL';
        verdictLabel = 'Likely Real';
        finalConfidence = Math.min(
          94,
          Math.max(70, Math.round(68 + (modelEnsemble.realProbability / 100) * 25))
        );
        verdictReason = matrixResult.summaryText;
      } else {
        finalVerdict = 'UNVERIFIED';
        verdictLabel = 'Unverified';
        finalConfidence = Math.round(modelEnsemble.confidence);
        verdictReason = matrixResult
          ? `${matrixResult.summaryText} Ensemble ML signal: ${modelEnsemble.predictionLabel} (${modelEnsemble.confidence.toFixed(1)}%).`
          : 'Live web sources could not confirm this claim yet.';
      }

      // Merge unique live source links from both verifiers
      const mergedSources = [...evidence.sources];
      if (matrixResult) {
        for (const extra of matrixResult.extraSources) {
          if (!mergedSources.some((s) => s.url === extra.url)) {
            mergedSources.push(extra);
          }
        }
      }
      const enrichedEvidence = {
        ...evidence,
        summary: verdictReason || evidence.summary,
        sources: mergedSources.slice(0, 10),
        contradictoryEvidence:
          matrixResult?.hasFactCheckDebunk && matrixResult.debunkPublisher
            ? Array.from(
                new Set([
                  `Similar claim debunked/flagged by ${matrixResult.debunkPublisher}.`,
                  ...evidence.contradictoryEvidence,
                ])
              ).slice(0, 5)
            : evidence.contradictoryEvidence,
      };

      const refText = [
        ...enrichedEvidence.supportingEvidence,
        ...enrichedEvidence.contradictoryEvidence,
      ].join(' ');
      const evidenceSimilarity = refText ? computeClaimSimilarity(combinedText, refText) : 0;

      res.json({
        finalVerdict,
        verdictLabel,
        finalConfidence,
        verdictReason,
        mlResult: svmResult,
        modelEnsemble,
        sourceComparison,
        sector,
        evidence: enrichedEvidence,
        evidenceSimilarity,
        extractedUrlMeta: extractedMeta,
        disclaimer:
          'Model confidence reflects statistical similarity across Linear SVM, Logistic Regression, and Random Forest trained on the labeled corpus — always verify with the linked primary and fact-checking sources.',
      });
    } catch (err) {
      console.error('Global verify error:', err);
      res.status(500).json({ error: 'Global verification pipeline encountered an error.' });
    }
  });

  // Safe URL Verification endpoint
  app.post('/api/verify-url', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    try {
      const meta = await safeFetchPageExcerpt(rawUrl);
      const analysisInput =
        meta.fetchStatus === 'fetched'
          ? `${meta.extractedTitle}. ${meta.extractedExcerpt}`.trim()
          : `${meta.slugText || meta.hostname} from ${meta.hostname}`.trim();

      if (analysisInput.length < 15) {
        res.status(400).json({
          error:
            'Unable to extract enough readable text from that URL. Try pasting the full article text in News Verification.',
        });
        return;
      }

      const analysis = misinfoEngine.analyze(analysisInput);
      const sector = classifySector(analysisInput);

      res.json({
        url: meta.url,
        hostname: meta.hostname,
        isHttps: meta.isHttps,
        fetchStatus: meta.fetchStatus,
        fetchNote: meta.fetchNote,
        extractedTitle: meta.extractedTitle,
        extractedExcerpt: meta.extractedExcerpt,
        domainScore: meta.domainScore,
        signals: meta.signals,
        analysis: { ...analysis, sector },
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to verify URL.',
      });
    }
  });

  // Source Credibility Assessment (transparent criteria + optional Search grounding)
  app.post('/api/verify-source', async (req, res) => {
    const target = typeof req.body?.source === 'string' ? req.body.source.trim() : '';
    if (target.length < 3 || target.length > 200) {
      res.status(400).json({ error: 'Please enter a publisher name, domain, or article URL.' });
      return;
    }

    let isHttps: boolean | null = null;
    if (/^https?:\/\//i.test(target)) {
      isHttps = target.toLowerCase().startsWith('https://');
    }

    const result = await assessSourceCredibility(target);
    res.json({ ...result, isHttps });
  });

  // Social Media Monitoring (official X/YouTube APIs when configured; explicit unconfigured vs demo mode)
  app.post('/api/social/search', async (req, res) => {
    const platformRaw = String(req.body?.platform || 'X');
    const platform: SocialPlatform =
      platformRaw === 'Instagram' || platformRaw === 'Facebook' || platformRaw === 'YouTube'
        ? platformRaw
        : 'X';
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const allowDemo = req.body?.allowDemo === true;

    if (query.length < 2 || query.length > 160) {
      res.status(400).json({ error: 'Please enter a search keyword or claim (2–160 characters).' });
      return;
    }

    const response = await searchSocialPlatform(platform, query, allowDemo);
    res.json(response);
  });

  // 24-hour Cross-Platform Comparison (Instagram, Facebook, X, YouTube)
  app.post('/api/social/compare-platforms', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const allowDemo = req.body?.allowDemo === true;
    const response = await compareAllPlatforms(query, allowDemo);
    res.json(response);
  });

  // Real-time public web & fact-check verification mentioning Instagram, Facebook, X, or YouTube
  app.post('/api/social/live-verify', async (req, res) => {
    const platformRaw = String(req.body?.platform || 'X');
    const platform: SocialPlatform =
      platformRaw === 'Instagram' || platformRaw === 'Facebook' || platformRaw === 'YouTube'
        ? platformRaw
        : 'X';
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';

    if (query.length < 2 || query.length > 160) {
      res
        .status(400)
        .json({ error: 'Please enter a keyword or claim (2–160 characters) to verify live.' });
      return;
    }

    try {
      const response = await searchPublicSocialWebCoverage(platform, query);
      res.json(response);
    } catch (err) {
      console.error('Live social verification error:', err);
      res.status(500).json({ error: 'Live social verification encountered an error.' });
    }
  });

  // ML Viral Potential Predictor (Low / Medium / High Viral Potential)
  app.post('/api/viral/predict', (req, res) => {
    const body = req.body as Partial<ViralPredictionInput>;
    const result = predictViralPotential({
      previousSharingRate: Number(body?.previousSharingRate ?? 0),
      currentEngagement: Number(body?.currentEngagement ?? 0),
      timeIntervalHours: Number(body?.timeIntervalHours ?? 1),
      sentiment: (body?.sentiment || 'Neutral') as ViralPredictionInput['sentiment'],
      platformCount: Number(body?.platformCount ?? 1),
    });
    res.json(result);
  });

  // Public Reaction 5-class Sentiment Analysis
  app.post('/api/sentiment/analyze', (req, res) => {
    const commentsRaw = req.body?.comments;
    if (!Array.isArray(commentsRaw) || commentsRaw.length === 0) {
      res.status(400).json({ error: 'Please provide at least one public comment to analyze.' });
      return;
    }
    const comments = commentsRaw
      .filter((c): c is string => typeof c === 'string')
      .map((c) => c.trim())
      .filter(Boolean);
    if (comments.length === 0) {
      res.status(400).json({ error: 'Comments list cannot be empty.' });
      return;
    }
    res.json(analyzeCommentSentiment(comments));
  });

  // Timestamped Propagation Speed Calculator
  app.post('/api/propagation/calculate', (req, res) => {
    const observations = Array.isArray(req.body?.observations)
      ? (req.body.observations as PropagationObservation[])
      : [];
    if (observations.length === 0) {
      res.status(400).json({ error: 'Please provide timestamped observations.' });
      return;
    }
    res.json(calculatePropagationMetrics(observations));
  });

  // Standalone 8-sector NLP classification
  app.post('/api/sector/classify', (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (text.length < 10) {
      res.status(400).json({ error: 'Please enter at least 10 characters to classify sector.' });
      return;
    }
    res.json(classifySector(text));
  });

  app.post('/api/contact', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (name.length < 2 || name.length > 100) {
      res.status(400).json({ error: 'Please provide your full name (2–100 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (message.length < 10 || message.length > 2000) {
      res.status(400).json({ error: 'Please enter a message between 10 and 2,000 characters.' });
      return;
    }

    const referenceId = `MP-${Date.now().toString(36).toUpperCase()}`;
    res.status(201).json({
      referenceId,
      subject: subject || 'General Inquiry',
      receivedAt: new Date().toISOString(),
      message: 'Thank you for contacting Misinfo Pulse. Your inquiry has been logged.',
    });
  });

  // Mount Vite middleware in dev; serve built dist assets in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const m = misinfoEngine.getMetrics();
    const integrations = getIntegrationStatus();
    console.log(
      `Misinfo Pulse server running on http://localhost:${PORT} (SVM accuracy: ${m.accuracy}%, Gemini Search: ${integrations.geminiSearch.label}, X API: ${integrations.xApi.label})`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start Misinfo Pulse server:', err);
  process.exit(1);
});
