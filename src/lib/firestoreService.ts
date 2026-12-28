import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { PredictionResult, SavedAnalysis, UserProfile } from '../types';

function clampString(val: string, maxLen: number): string {
  const trimmed = val.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

export async function ensureUserProfile(input: {
  userId: string;
  displayName: string;
  email: string;
  organization?: string;
}): Promise<UserProfile> {
  const path = `users/${input.userId}`;
  try {
    const ref = doc(db, 'users', input.userId);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      const data = snap.data();
      return {
        userId: String(data.userId),
        displayName: String(data.displayName),
        email: String(data.email),
        organization: String(data.organization || ''),
        role: 'analyst',
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
      };
    }

    const safeName = clampString(input.displayName || input.email.split('@')[0] || 'Analyst', 80);
    const safeEmail = clampString(input.email, 160);
    const safeOrg = clampString(input.organization || 'Independent Researcher', 120);

    await setDoc(ref, {
      userId: input.userId,
      displayName: safeName,
      email: safeEmail,
      organization: safeOrg,
      role: 'analyst',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      userId: input.userId,
      displayName: safeName,
      email: safeEmail,
      organization: safeOrg,
      role: 'analyst',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      userId: String(data.userId),
      displayName: String(data.displayName),
      email: String(data.email),
      organization: String(data.organization || ''),
      role: 'analyst',
      createdAt: toDate(data.createdAt),
      updatedAt: toDate(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserProfile(
  userId: string,
  updates: { displayName: string; organization: string }
): Promise<void> {
  const path = `users/${userId}`;
  try {
    const safeName = clampString(updates.displayName || 'Analyst', 80);
    const safeOrg = clampString(updates.organization, 120);
    await updateDoc(doc(db, 'users', userId), {
      displayName: safeName,
      organization: safeOrg,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAnalysisRecord(
  originalText: string,
  result: PredictionResult
): Promise<SavedAnalysis> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('You must be signed in to save analyses to your history.');
  }
  const analysisId = makeDocId('anl');
  const path = `analyses/${analysisId}`;

  const headline = clampString(result.headline || 'Untitled article', 160);
  const contentSnippet = clampString(originalText, 1200);
  const contentLength = Math.max(15, Math.min(15000, originalText.trim().length));
  const summary = clampString(result.summary, 500);
  const explanation = clampString(result.explanation, 1000);
  const topKeywords = result.keywords
    .slice(0, 10)
    .map((k) => clampString(k.term, 60))
    .filter(Boolean);

  try {
    await setDoc(doc(db, 'analyses', analysisId), {
      ownerId: uid,
      headline,
      contentSnippet,
      contentLength,
      prediction: result.prediction,
      confidence: Math.max(0, Math.min(100, Number(result.confidence))),
      riskLevel: result.riskLevel,
      svmMargin: Math.max(-20, Math.min(20, Number(result.svmMargin))),
      propagationScore: Math.max(0, Math.min(100, Number(result.propagationScore))),
      summary,
      explanation,
      topKeywords,
      createdAt: serverTimestamp(),
    });

    return {
      id: analysisId,
      ownerId: uid,
      headline,
      contentSnippet,
      contentLength,
      prediction: result.prediction,
      confidence: result.confidence,
      riskLevel: result.riskLevel,
      svmMargin: result.svmMargin,
      propagationScore: result.propagationScore,
      summary,
      explanation,
      topKeywords,
      createdAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserAnalyses(userId: string, maxItems = 50): Promise<SavedAnalysis[]> {
  const path = 'analyses';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(Math.min(100, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId),
        headline: String(data.headline),
        contentSnippet: String(data.contentSnippet),
        contentLength: Number(data.contentLength),
        prediction: data.prediction === 'FAKE' ? 'FAKE' : 'REAL',
        confidence: Number(data.confidence),
        riskLevel: (['Low', 'Moderate', 'High', 'Critical'].includes(data.riskLevel)
          ? data.riskLevel
          : 'Low') as SavedAnalysis['riskLevel'],
        svmMargin: Number(data.svmMargin),
        propagationScore: Number(data.propagationScore),
        summary: String(data.summary),
        explanation: String(data.explanation),
        topKeywords: Array.isArray(data.topKeywords)
          ? data.topKeywords.filter((k: unknown): k is string => typeof k === 'string')
          : [],
        createdAt: toDate(data.createdAt),
      };
    });
  } catch (error) {
    // Fallback without orderBy if composite index is still initializing
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('index')) {
      try {
        const fallbackQ = query(
          collection(db, path),
          where('ownerId', '==', userId),
          limit(Math.min(100, Math.max(1, maxItems)))
        );
        const snap = await getDocs(fallbackQ);
        const rows = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            headline: String(data.headline),
            contentSnippet: String(data.contentSnippet),
            contentLength: Number(data.contentLength),
            prediction: (data.prediction === 'FAKE' ? 'FAKE' : 'REAL') as SavedAnalysis['prediction'],
            confidence: Number(data.confidence),
            riskLevel: (['Low', 'Moderate', 'High', 'Critical'].includes(data.riskLevel)
              ? data.riskLevel
              : 'Low') as SavedAnalysis['riskLevel'],
            svmMargin: Number(data.svmMargin),
            propagationScore: Number(data.propagationScore),
            summary: String(data.summary),
            explanation: String(data.explanation),
            topKeywords: Array.isArray(data.topKeywords)
              ? data.topKeywords.filter((k: unknown): k is string => typeof k === 'string')
              : [],
            createdAt: toDate(data.createdAt),
          };
        });
        return rows.sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
      } catch (innerErr) {
        handleFirestoreError(innerErr, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteAnalysisRecord(analysisId: string): Promise<void> {
  const path = `analyses/${analysisId}`;
  try {
    await deleteDoc(doc(db, 'analyses', analysisId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveContactMessageRecord(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
  referenceId: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;

  const messageId = makeDocId('msg');
  const path = `contactMessages/${messageId}`;
  try {
    await setDoc(doc(db, 'contactMessages', messageId), {
      ownerId: uid,
      name: clampString(input.name, 100),
      email: clampString(input.email, 160),
      subject: clampString(input.subject || 'General Inquiry', 120),
      message: clampString(input.message, 2000),
      referenceId: clampString(input.referenceId, 40),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
