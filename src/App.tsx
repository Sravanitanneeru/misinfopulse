import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { SidebarLayout } from './components/SidebarLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { listUserAnalyses } from './lib/firestoreService';
import {
  AboutPage,
  ContactPage,
  ProfilePage,
} from './pages/AboutContactProfilePages';
import {
  PropagationNetworkPage,
  SharingAnalysisPage,
} from './pages/AnalyticsSubPages';
import { AuthPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import {
  GeographicAnalysisPage,
  PublicReactionPage,
  SectorAnalysisPage,
} from './pages/IntelligencePages';
import { NewsVerificationPage } from './pages/NewsVerificationPage';
import { ReportsPage, SettingsPage } from './pages/ReportsAndSettingsPages';
import { SocialMonitoringPage } from './pages/SocialMonitoringPage';
import { SourceVerificationPage } from './pages/SourceVerificationPage';
import { UrlVerificationPage } from './pages/UrlVerificationPage';
import type {
  AppRoute,
  IntegrationStatus,
  ModelMetrics,
  PredictionResult,
  SavedAnalysis,
} from './types';

const VALID_ROUTES = new Set<AppRoute>([
  'home',
  'dashboard',
  'analyze',
  'url-verify',
  'sources',
  'social-instagram',
  'social-facebook',
  'social-x',
  'social-youtube',
  'propagation',
  'sharing',
  'reactions',
  'sectors',
  'geography',
  'history',
  'reports',
  'settings',
  'about',
  'contact',
  'login',
  'register',
  'profile',
]);

function readRouteFromHash(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const cleaned = window.location.hash.replace(/^#\/?/, '').split('?')[0] as AppRoute;
  return VALID_ROUTES.has(cleaned) ? cleaned : 'home';
}

function MisinfoPulseShell() {
  const { user, authReady } = useAuth();
  const [route, setRoute] = useState<AppRoute>(readRouteFromHash);
  const historyStackRef = useRef<AppRoute[]>([]);
  const skipNextPushRef = useRef(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);
  const [analyses, setAnalyses] = useState<SavedAnalysis[]>([]);
  const [loadingAnalyses, setLoadingAnalyses] = useState(false);
  const [handoff, setHandoff] = useState<{ text: string; result?: PredictionResult | null } | null>(
    null
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mp_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('mp_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Sync browser hash changes (back / forward buttons)
  useEffect(() => {
    const onHashChange = () => {
      const next = readRouteFromHash();
      if (skipNextPushRef.current) {
        skipNextPushRef.current = false;
      }
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Load real TF-IDF + SVM evaluation metrics & integration status once from backend
  useEffect(() => {
    let active = true;
    fetch('/api/model/metrics')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.accuracy === 'number') {
          setMetrics(data as ModelMetrics);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch model metrics:', err);
      });

    fetch('/api/integrations/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && data.svmEngine) {
          setIntegrations(data as IntegrationStatus);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch integration status:', err);
      });

    return () => {
      active = false;
    };
  }, []);

  const refreshAnalyses = useCallback(async () => {
    if (!authReady || !user) {
      setAnalyses([]);
      return;
    }
    setLoadingAnalyses(true);
    try {
      const items = await listUserAnalyses(user.uid, 50);
      setAnalyses(items);
    } catch (err) {
      console.error('Could not load saved analyses:', err);
    } finally {
      setLoadingAnalyses(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void refreshAnalyses();
  }, [refreshAnalyses]);

  const routeRef = useRef<AppRoute>(route);
  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  const navigate = useCallback((nextRoute: AppRoute, sectionId?: string) => {
    const current = routeRef.current;
    if (nextRoute !== current) {
      historyStackRef.current.push(current);
      if (historyStackRef.current.length > 30) {
        historyStackRef.current.shift();
      }
      routeRef.current = nextRoute;
      setCanGoBack(true);
      setRoute(nextRoute);
    }
    const targetHash = nextRoute === 'home' ? '#/' : `#/${nextRoute}`;
    if (window.location.hash !== targetHash) {
      skipNextPushRef.current = true;
      window.location.hash = targetHash;
    }

    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const goBack = useCallback(() => {
    const prev = historyStackRef.current.pop();
    setCanGoBack(historyStackRef.current.length > 0);
    const target: AppRoute = prev ?? 'home';
    routeRef.current = target;
    setRoute(target);
    const targetHash = target === 'home' ? '#/' : `#/${target}`;
    if (window.location.hash !== targetHash) {
      skipNextPushRef.current = true;
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <SidebarLayout
      currentRoute={route}
      onNavigate={navigate}
      onBack={goBack}
      canGoBack={canGoBack || route !== 'home'}
      collapsed={sidebarCollapsed}
      onToggleCollapse={toggleSidebar}
      footer={<Footer onNavigate={navigate} />}
    >
      {route === 'home' && (
        <HomePage
          onNavigate={navigate}
          metrics={metrics}
          analyses={analyses}
          onAnalysisSaved={refreshAnalyses}
          onOpenFullAnalysis={(text, result) => {
            setHandoff({ text, result });
            navigate('analyze');
          }}
        />
      )}
      {route === 'dashboard' && (
        <DashboardPage
          onNavigate={navigate}
          metrics={metrics}
          analyses={analyses}
          loadingAnalyses={loadingAnalyses}
        />
      )}
      {route === 'analyze' && (
        <NewsVerificationPage
          onAnalysisSaved={refreshAnalyses}
          initialDraft={handoff}
          onDraftConsumed={() => setHandoff(null)}
        />
      )}
      {route === 'url-verify' && (
        <UrlVerificationPage
          onNavigate={navigate}
          onAnalysisSaved={refreshAnalyses}
          onOpenFullAnalysis={(text, result) => {
            setHandoff({ text, result });
            navigate('analyze');
          }}
        />
      )}
      {route === 'sources' && <SourceVerificationPage metrics={metrics} />}
      {route === 'social-instagram' && (
        <SocialMonitoringPage platform="Instagram" integrations={integrations} />
      )}
      {route === 'social-facebook' && (
        <SocialMonitoringPage platform="Facebook" integrations={integrations} />
      )}
      {route === 'social-x' && <SocialMonitoringPage platform="X" integrations={integrations} />}
      {route === 'social-youtube' && (
        <SocialMonitoringPage platform="YouTube" integrations={integrations} />
      )}
      {route === 'propagation' && (
        <PropagationNetworkPage metrics={metrics} analyses={analyses} onNavigate={navigate} />
      )}
      {route === 'sharing' && (
        <SharingAnalysisPage metrics={metrics} analyses={analyses} onNavigate={navigate} />
      )}
      {route === 'reactions' && <PublicReactionPage />}
      {route === 'sectors' && <SectorAnalysisPage analyses={analyses} />}
      {route === 'geography' && <GeographicAnalysisPage />}
      {route === 'history' && (
        <HistoryPage
          onNavigate={navigate}
          analyses={analyses}
          loadingAnalyses={loadingAnalyses}
          onRefresh={refreshAnalyses}
        />
      )}
      {route === 'reports' && (
        <ReportsPage metrics={metrics} analyses={analyses} onNavigate={navigate} />
      )}
      {route === 'about' && <AboutPage metrics={metrics} onNavigate={navigate} />}
      {route === 'settings' && (
        <SettingsPage
          sidebarCollapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebar}
          onNavigate={navigate}
          integrations={integrations}
        />
      )}
      {route === 'contact' && <ContactPage />}
      {route === 'login' && <AuthPage mode="login" onNavigate={navigate} />}
      {route === 'register' && <AuthPage mode="register" onNavigate={navigate} />}
      {route === 'profile' && <ProfilePage analyses={analyses} onNavigate={navigate} />}
    </SidebarLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MisinfoPulseShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
