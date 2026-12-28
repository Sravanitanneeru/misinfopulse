import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { saveContactMessageRecord } from '../lib/firestoreService';
import type { AppRoute, ModelMetrics, SavedAnalysis } from '../types';

export function AboutPage({
  metrics,
  onNavigate,
}: {
  metrics: ModelMetrics | null;
  onNavigate: (route: AppRoute) => void;
}) {
  return (
    <div className="bg-[#F4F7FB] min-h-[calc(100vh-4rem)] py-12 sm:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="space-y-4">
          <p className="text-xs font-semibold text-[#0284C7]">About Misinfo Pulse</p>
          <h1
            className="font-display text-3xl sm:text-5xl font-bold text-[#0B1F3A] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            Built to make automated news verification explainable
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
            Misinfo Pulse is an intelligent misinformation detection platform designed to identify
            potentially fake or misleading news using Machine Learning and Natural Language
            Processing techniques. It analyzes textual content, identifies suspicious patterns, and
            provides users with prediction results and supporting explanations.
          </p>
        </div>

        <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/8]">
          <img
            src="/src/assets/images/about_verification_desk_1798210409095.jpg"
            alt="Misinfo Pulse research environment"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>

        {/* Live ML Specification & Honest Evaluation */}
        <section className="bg-white rounded-2xl border border-slate-200 p-7 sm:p-10 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B1F3A] mb-2">
              Machine Learning Methodology
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {metrics?.evaluationNote ||
                'Every analysis runs through a real TF-IDF vectorizer and L2-regularized Linear Support Vector Machine trained on a balanced labeled news corpus.'}
            </p>
          </div>

          {metrics && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                <div className="border-t-2 border-[#0B1F3A] pt-3">
                  <p className="text-xs text-slate-500">Holdout Accuracy</p>
                  <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                    {metrics.accuracy.toFixed(1)}%
                  </p>
                </div>
                <div className="border-t-2 border-[#0284C7] pt-3">
                  <p className="text-xs text-slate-500">5-Fold CV Mean</p>
                  <p className="font-mono text-2xl font-bold text-[#0284C7] tabular-nums">
                    {metrics.crossValidationAccuracy.toFixed(1)}%
                  </p>
                </div>
                <div className="border-t-2 border-[#0B1F3A] pt-3">
                  <p className="text-xs text-slate-500">F1 Score</p>
                  <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                    {metrics.f1Score.toFixed(1)}%
                  </p>
                </div>
                <div className="border-t-2 border-[#0284C7] pt-3">
                  <p className="text-xs text-slate-500">Corpus Size</p>
                  <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                    {metrics.datasetSize}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
                <div>
                  <h3 className="text-sm font-bold text-red-800 mb-3">
                    Highest Learned FAKE Indicators
                  </h3>
                  <div className="space-y-1.5 text-xs font-mono">
                    {metrics.topFakeTerms.map((item) => (
                      <div key={item.term} className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-700">{item.term}</span>
                        <span className="text-red-700 tabular-nums">+{item.weight.toFixed(3)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-emerald-800 mb-3">
                    Highest Learned REAL Indicators
                  </h3>
                  <div className="space-y-1.5 text-xs font-mono">
                    {metrics.topRealTerms.map((item) => (
                      <div key={item.term} className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-700">{item.term}</span>
                        <span className="text-emerald-700 tabular-nums">{item.weight.toFixed(3)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="pt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('analyze')}
              className="px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132E54] cursor-pointer"
            >
              Test the Analyzer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-[#0B1F3A] text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Contact Team
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { user, profile } = useAuth();
  const [name, setName] = useState(profile?.displayName || '');
  const [email, setEmail] = useState(profile?.email || user?.email || '');
  const [subject, setSubject] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{ referenceId: string; text: string } | null>(
    null
  );

  useEffect(() => {
    if (profile?.displayName && !name) setName(profile.displayName);
    if ((profile?.email || user?.email) && !email) setEmail(profile?.email || user?.email || '');
  }, [profile, user, name, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmation(null);
    setBusy(true);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not submit inquiry.');

      if (user?.emailVerified) {
        try {
          await saveContactMessageRecord({
            name,
            email,
            subject,
            message,
            referenceId: data.referenceId,
          });
        } catch (fsErr) {
          console.error('Optional Firestore contact save failed:', fsErr);
        }
      }

      setConfirmation({
        referenceId: data.referenceId,
        text: data.message,
      });
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-[#F4F7FB] min-h-[calc(100vh-4rem)] py-12 sm:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#0284C7] mb-2">Get in Touch</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] tracking-tight mb-3">
              Contact Misinfo Pulse
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Questions about the SVM classification methodology, dataset expansion, or integration
              into academic and newsroom workflows? Send us a message below.
            </p>
          </div>
          <div className="space-y-4 pt-2 text-sm text-slate-700">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B1F3A]">Email</p>
                <p className="text-slate-600">research@misinfopulse.app</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B1F3A]">Research Desk</p>
                <p className="text-slate-600">Digital Verification & NLP Systems Lab</p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-7 sm:p-8 shadow-sm space-y-4"
        >
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 flex items-start gap-2 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}
          {confirmation && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
              <div>
                <p className="font-semibold">{confirmation.text}</p>
                <p className="text-xs font-mono mt-1">Reference: {confirmation.referenceId}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">Subject</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            >
              <option>General Inquiry</option>
              <option>Model Feedback / False Positive Report</option>
              <option>Academic Research Collaboration</option>
              <option>Technical Support</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">Message</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message here (minimum 10 characters)..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            Send Message
          </button>
        </form>
      </div>
    </div>
  );
}

export function ProfilePage({
  analyses,
  onNavigate,
}: {
  analyses: SavedAnalysis[];
  onNavigate: (route: AppRoute) => void;
}) {
  const { user, profile, saveProfileChanges, logout } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [organization, setOrganization] = useState(profile?.organization || '');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName || '');
    setOrganization(profile?.organization || '');
  }, [profile]);

  if (!user) {
    return (
      <div className="bg-[#F4F7FB] min-h-[calc(100vh-4rem)] py-16 px-4 text-center">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-10">
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A] mb-2">
            Not Signed In
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Sign in to manage your analyst profile and access saved history.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-6 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132E54] cursor-pointer"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  const fakeCount = analyses.filter((a) => a.prediction === 'FAKE').length;
  const realCount = analyses.filter((a) => a.prediction === 'REAL').length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      await saveProfileChanges(displayName, organization);
      setStatus('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    onNavigate('home');
  };

  return (
    <div className="bg-[#F4F7FB] min-h-[calc(100vh-4rem)] py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0284C7] mb-1">Account Settings</p>
            <h1 className="font-display text-3xl font-bold text-[#0B1F3A] tracking-tight">
              User Profile
            </h1>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs text-slate-500">Total Saved Analyses</p>
            <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">
              {analyses.length}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs text-slate-500">Flagged as FAKE</p>
            <p className="font-mono text-2xl font-bold text-red-700 tabular-nums mt-1">
              {fakeCount}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs text-slate-500">Identified as REAL</p>
            <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">
              {realCount}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-slate-200 p-7 sm:p-8 space-y-5"
        >
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
            <div className="w-12 h-12 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center font-display font-bold text-lg shrink-0">
              {(profile?.displayName || user.email || 'A').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <p className="font-display font-bold text-[#0B1F3A]">
                {profile?.displayName || 'Analyst'}
              </p>
              <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7]" />
                {user.email} · Analyst role
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {error}
            </div>
          )}
          {status && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
              {status}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
                Organization / Institution
              </label>
              <input
                type="text"
                maxLength={120}
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-[#0B1F3A] hover:bg-slate-50 text-sm font-semibold cursor-pointer"
            >
              View History
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
