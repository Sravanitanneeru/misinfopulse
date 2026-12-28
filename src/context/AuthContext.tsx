import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  ensureUserProfile,
  fetchUserProfile,
  updateUserProfile as updateFirestoreProfile,
} from '../lib/firestoreService';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    name: string,
    email: string,
    password: string,
    organization: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveProfileChanges: (displayName: string, organization: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          if (firebaseUser.emailVerified) {
            const prof = await ensureUserProfile({
              userId: firebaseUser.uid,
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Analyst',
              email: firebaseUser.email || 'user@misinfopulse.app',
            });
            setProfile(prof);
          } else {
            const existing = await fetchUserProfile(firebaseUser.uid).catch(() => null);
            setProfile(
              existing || {
                userId: firebaseUser.uid,
                displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Analyst',
                email: firebaseUser.email || '',
                organization: 'Pending Email Verification',
                role: 'analyst',
                createdAt: null,
                updatedAt: null,
              }
            );
          }
        } catch (err) {
          console.error('Could not load user profile:', err);
          setProfile({
            userId: firebaseUser.uid,
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Analyst',
            email: firebaseUser.email || '',
            organization: 'Independent Researcher',
            role: 'analyst',
            createdAt: null,
            updatedAt: null,
          });
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    if (cred.user.emailVerified) {
      const prof = await ensureUserProfile({
        userId: cred.user.uid,
        displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'Analyst',
        email: cred.user.email || '',
      });
      setProfile(prof);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string, organization: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      setProfile({
        userId: cred.user.uid,
        displayName: name.trim(),
        email: email.trim(),
        organization: organization.trim() || 'Independent Researcher',
        role: 'analyst',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    },
    []
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    const loaded = await fetchUserProfile(auth.currentUser.uid);
    if (loaded) setProfile(loaded);
  }, []);

  const saveProfileChanges = useCallback(
    async (displayName: string, organization: string) => {
      if (!auth.currentUser) throw new Error('Please sign in first.');
      if (!auth.currentUser.emailVerified) {
        throw new Error('Please sign in with a verified Google account to persist profile updates.');
      }
      await updateFirestoreProfile(auth.currentUser.uid, { displayName, organization });
      setProfile((prev) =>
        prev
          ? { ...prev, displayName: displayName.trim(), organization: organization.trim(), updatedAt: new Date() }
          : null
      );
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        logout,
        refreshProfile,
        saveProfileChanges,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
