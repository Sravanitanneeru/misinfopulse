import { GoogleGenAI } from '@google/genai';
import { verifyClaimViaLiveNewsFeeds } from './newsSearchVerifier.ts';

export interface GroundedSource {
  title: string;
  url: string;
  snippet?: string;
  publisher?: string;
  publishedAt?: string | null;
  provider?: string;
}

export interface EvidenceVerificationResult {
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
}

export interface SourceCredibilityResult {
  status: 'live' | 'unavailable' | 'error';
  publisher: string;
  assessmentSummary: string;
  verificationStatus: 'Corroborated' | 'Mixed Signals' | 'Insufficient Record' | 'Caution Advised';
  criteriaNotes: string[];
  relatedSources: GroundedSource[];
  errorMessage?: string;
  checkedAt: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key.trim() === '' || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractUrlCitations(interaction: unknown): GroundedSource[] {
  const byUrl = new Map<string, GroundedSource>();
  const steps = (interaction as { steps?: Array<Record<string, unknown>> })?.steps ?? [];

  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block?.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            if (ann?.type === 'url_citation' && typeof ann.url === 'string' && ann.url.startsWith('http')) {
              if (!byUrl.has(ann.url)) {
                byUrl.set(ann.url, {
                  url: ann.url,
                  title:
                    typeof ann.title === 'string' && ann.title.trim()
                      ? ann.title.trim()
                      : new URL(ann.url).hostname,
                });
              }
            }
          }
        }
      }
    }
  }
  return Array.from(byUrl.values()).slice(0, 8);
}

function extractJsonBlock(text: string): Record<string, unknown> | null {
  const cleaned = text.trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace <= firstBrace) return null;
  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function verifyClaimWithSearch(input: {
  headline: string;
  articleText: string;
  url?: string;
}): Promise<EvidenceVerificationResult> {
  const checkedAt = new Date().toISOString();
  const todayIso = new Date().toISOString().slice(0, 10);
  const yesterdayIso = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const ai = getGeminiClient();

  // Always run live Google News + Bing News RSS cross-check in parallel so we have
  // independent sources even when Gemini Search hits 429 quota limits.
  const rssPromise = verifyClaimViaLiveNewsFeeds({
    headline: input.headline,
    articleText: input.articleText,
  });

  if (!ai) {
    return await rssPromise;
  }

  const prompt = [
    'You are a strict, neutral fact-checking research analyst. Use Google Search to check accessible news websites and trusted fact-checking records regarding the claim below.',
    `Calendar reference: Today is ${todayIso}; Yesterday was ${yesterdayIso}. Use these exact dates when evaluating relative terms like "today", "yesterday", "last night", "ninna", or "eroju".`,
    'CRITICAL RULES:',
    '- Do NOT assume a calm-sounding sentence is REAL. Verify whether the event ACTUALLY happened in live news reports.',
    '- If a claimed major event (e.g., plane crash, disaster, death, policy change) has NO confirming credible news reports for the stated date/location, return "UNVERIFIED" (or "FAKE" if explicitly debunked or contradicted).',
    '- Return "REAL" ONLY when credible news sources directly confirm the specific claim.',
    `Headline: ${input.headline || '(none provided)'}`,
    `Article/Claim Text: ${input.articleText.slice(0, 3500)}`,
    input.url ? `Source URL: ${input.url}` : '',
    '',
    'Respond strictly with a single JSON object using these keys:',
    '{',
    '  "verdict": "REAL" | "FAKE" | "UNVERIFIED",',
    '  "summary": "2 concise factual sentences explaining what accessible news sources actually show for the stated date",',
    '  "mainClaims": ["up to 3 concise extracted verifiable claims"],',
    '  "supportingEvidence": ["up to 3 concise bullets from sources supporting the claim, empty if none"],',
    '  "contradictoryEvidence": ["up to 3 concise bullets from sources contradicting or debunking the claim, empty if none"]',
    '}',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const geminiCall = Promise.race([
      ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        tools: [{ type: 'google_search' }],
        store: false,
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini Search timeout')), 8000)
      ),
    ]);

    const [interaction, rssResult] = await Promise.all([geminiCall, rssPromise]);

    const outputText = interaction.output_text ?? '';
    const geminiSources = extractUrlCitations(interaction);
    const parsed = extractJsonBlock(outputText);

    const rawVerdict = String(parsed?.verdict ?? 'UNVERIFIED').toUpperCase();
    let verdict: EvidenceVerificationResult['verdict'] =
      rawVerdict === 'REAL' || rawVerdict === 'FAKE' ? rawVerdict : 'UNVERIFIED';

    // Never allow a REAL verdict if neither Gemini nor RSS found a single source!
    const mergedSources: GroundedSource[] = [...geminiSources];
    for (const s of rssResult.sources) {
      if (!mergedSources.some((m) => m.url === s.url)) mergedSources.push(s);
    }
    if (verdict === 'REAL' && mergedSources.length === 0) {
      verdict = 'UNVERIFIED';
    }

    const toStringArr = (val: unknown): string[] =>
      Array.isArray(val)
        ? val.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 4)
        : [];

    return {
      status: 'live',
      verdict,
      providerLabel: `Gemini Search Grounding + ${rssResult.providerLabel}`,
      timeframeChecked: rssResult.timeframeChecked,
      summary:
        typeof parsed?.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim()
          : rssResult.summary,
      mainClaims: toStringArr(parsed?.mainClaims),
      supportingEvidence: toStringArr(parsed?.supportingEvidence),
      contradictoryEvidence: toStringArr(parsed?.contradictoryEvidence),
      sources: mergedSources.slice(0, 8),
      checkedAt,
    };
  } catch (err) {
    // Gracefully fall back to live Google News + Bing News RSS instead of failing!
    const rssResult = await rssPromise;
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ...rssResult,
      errorMessage: msg.includes('429')
        ? 'Gemini Search quota temporarily reached — verified directly using live Google News + Bing News feeds.'
        : msg.slice(0, 180),
    };
  }
}

export async function assessSourceCredibility(target: string): Promise<SourceCredibilityResult> {
  const checkedAt = new Date().toISOString();
  const ai = getGeminiClient();

  if (!ai) {
    return {
      status: 'unavailable',
      publisher: target,
      assessmentSummary:
        'External reputation lookup is unavailable without GEMINI_API_KEY configured on the server. Note: unfamiliar publishers are never automatically labeled fake.',
      verificationStatus: 'Insufficient Record',
      criteriaNotes: [
        'HTTPS encryption and URL structure checked locally.',
        'Independent fact-check and newsroom archive lookup requires search grounding.',
      ],
      relatedSources: [],
      errorMessage: 'GEMINI_API_KEY not configured on server.',
      checkedAt,
    };
  }

  const prompt = [
    'Use Google Search to assess the news publisher, website, or source name below using transparent editorial credibility criteria.',
    'Do NOT label a source fake merely because it is small or unfamiliar. If there is little independent information, use "Insufficient Record".',
    `Source to evaluate: ${target}`,
    '',
    'Respond strictly with a single JSON object:',
    '{',
    '  "publisher": "resolved name of publisher or domain",',
    '  "verificationStatus": "Corroborated" | "Mixed Signals" | "Insufficient Record" | "Caution Advised",',
    '  "assessmentSummary": "2-3 neutral factual sentences about ownership, editorial standards, or fact-check history found online",',
    '  "criteriaNotes": ["3 concise transparent criteria observations (e.g., editorial transparency, corrections policy, independent references)"]',
    '}',
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const outputText = interaction.output_text ?? '';
    const relatedSources = extractUrlCitations(interaction);
    const parsed = extractJsonBlock(outputText);

    const allowedStatuses: SourceCredibilityResult['verificationStatus'][] = [
      'Corroborated',
      'Mixed Signals',
      'Insufficient Record',
      'Caution Advised',
    ];
    const candidateStatus = String(parsed?.verificationStatus ?? 'Insufficient Record');
    const verificationStatus = allowedStatuses.includes(
      candidateStatus as SourceCredibilityResult['verificationStatus']
    )
      ? (candidateStatus as SourceCredibilityResult['verificationStatus'])
      : 'Insufficient Record';

    return {
      status: 'live',
      publisher:
        typeof parsed?.publisher === 'string' && parsed.publisher.trim()
          ? parsed.publisher.trim()
          : target,
      assessmentSummary:
        typeof parsed?.assessmentSummary === 'string' && parsed.assessmentSummary.trim()
          ? parsed.assessmentSummary.trim()
          : outputText.slice(0, 420).trim(),
      verificationStatus,
      criteriaNotes: Array.isArray(parsed?.criteriaNotes)
        ? parsed.criteriaNotes.filter((n): n is string => typeof n === 'string').slice(0, 5)
        : [],
      relatedSources,
      checkedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      publisher: target,
      assessmentSummary: 'Could not retrieve external source records due to an upstream error.',
      verificationStatus: 'Insufficient Record',
      criteriaNotes: ['Review publisher ownership, author bylines, and primary citations manually.'],
      relatedSources: [],
      errorMessage: err instanceof Error ? err.message.slice(0, 220) : String(err),
      checkedAt,
    };
  }
}

export function isGeminiSearchConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim() !== '' && key !== 'MY_GEMINI_API_KEY');
}
