import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, AlertCircle } from 'lucide-react';
import { BRAND_ASSETS } from '../data/careers';
import { storageService } from '../services/storage';
import type { WorkspaceState } from '../types';
import { BrandLogo, ImageWithFallback } from './shared/UIPrimitives';

interface AuthViewProps {
  initialMode?: 'signin' | 'signup';
  onAuthenticated: (workspace: WorkspaceState) => void;
  onEnterDemo: () => void;
  onBackToLanding: () => void;
}

export default function AuthView({
  initialMode = 'signup',
  onAuthenticated,
  onEnterDemo,
  onBackToLanding,
}: AuthViewProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      const workspace =
        mode === 'signup'
          ? await storageService.registerUser(fullName.trim(), cleanEmail, password)
          : await storageService.signInUser(cleanEmail, password);
      onAuthenticated(workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8F6] grid grid-cols-1 lg:grid-cols-12">
      {/* Editorial Left Panel */}
      <div className="lg:col-span-5 bg-[#101827] text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <ImageWithFallback
            src={BRAND_ASSETS.heroStrategy}
            alt="Strategic manuscript geometry"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101827] via-[#101827]/80 to-[#101827]/70" />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 text-xs text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <div className="mt-7">
            <BrandLogo surface="dark" size="lg" />
          </div>
        </div>

        <div className="relative my-10">
          <h1 className="font-serif text-3xl font-semibold leading-snug text-white">
            Strategy without execution produces no results.
          </h1>
          <p className="mt-4 text-sm text-white/70 leading-relaxed">
            Your student profile, skill assessments, gap analyses, adaptive roadmap, and mentor
            conversations persist automatically across sessions so every study hour compounds.
          </p>
        </div>

        <div className="relative pt-6 border-t border-white/10 text-xs text-white/60">
          Dhyeya · Anvikshiki · Atmabala · Niti · Kriya · Siddhi
        </div>
      </div>

      {/* Form Right Panel */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          {/* Segmented Mode Switch */}
          <div className="inline-flex p-1 bg-[#172033]/5 rounded-lg mb-8">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-[#101827] shadow-sm'
                  : 'text-[#788092] hover:text-[#101827]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-white text-[#101827] shadow-sm'
                  : 'text-[#788092] hover:text-[#101827]'
              }`}
            >
              Sign In
            </button>
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827]">
            {mode === 'signup' ? 'Begin Your Career Strategy' : 'Welcome Back, Strategist'}
          </h2>
          <p className="text-sm text-[#788092] mt-2">
            {mode === 'signup'
              ? 'Set up your persistent profile to unlock tailored assessments and your 5-phase roadmap.'
              : 'Sign in to resume your roadmap, skill analytics, and Kautilya AI mentor.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#D85C5C]/30 bg-[#D85C5C]/5 px-4 py-3 text-xs text-[#D85C5C] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Ananya Verma"
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] transition-colors"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] transition-colors"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting
                ? 'Authenticating...'
                : mode === 'signup'
                ? 'Create Account & Start Onboarding'
                : 'Sign In to Workspace'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Clearly Labelled Demo Mode Entry */}
          <div className="mt-8 pt-6 border-t border-[#172033]/10">
            <div className="rounded-xl bg-white border border-[#172033]/10 p-5">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#D99A32]/15 text-[#C27D16] flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-[#101827]">
                    Instant Demo Mode (Pre-Loaded Student Profile)
                  </h3>
                  <p className="text-xs text-[#788092] mt-1 leading-relaxed">
                    Explore the full Kautilya AI platform immediately as Aarav Sharma (AI/ML Track)
                    with live Gemini mentor, roadmap, projects, and charts—all edits save locally.
                  </p>
                  <button
                    type="button"
                    onClick={onEnterDemo}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C27D16] hover:text-[#101827] transition-colors cursor-pointer"
                  >
                    Enter Demo Workspace
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
