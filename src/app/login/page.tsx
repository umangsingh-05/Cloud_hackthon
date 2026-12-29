'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Check,
  Cloud,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const DEMO_EMAIL = 'demo@cloudwise.dev';
const DEMO_PASSWORD = 'CloudWise@2026';

function getSafeNextPath(raw: string | null): string {
  if (!raw) return '/';
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed === '/login' ||
    trimmed.startsWith('/login?')
  ) {
    return '/';
  }
  return trimmed;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<'email' | 'password' | null>(null);

  const handleCopy = async (field: 'email' | 'password', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const handleFillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.error || 'Invalid email or password.');
        setSubmitting(false);
        return;
      }

      const nextPath = getSafeNextPath(searchParams.get('next'));
      window.location.assign(nextPath);
    } catch {
      setError('Network error while signing in. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6fb] lg:grid lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#070b18] via-[#131d47] to-[#3b1d7a] p-10 text-white lg:col-span-5 lg:flex xl:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-purple-500/25 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 shadow-lg shadow-indigo-950/60">
            <Cloud className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight text-white">
              CloudWise
            </div>
            <div className="text-xs font-medium text-indigo-300/90">
              ABES Hackathon 2026
            </div>
          </div>
        </div>

        <div className="relative z-10 my-auto py-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100 backdrop-blur-xs">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            ABES Cloud Hackathon 2026 · Problem 2
          </div>
          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight xl:text-4xl">
            Smart Cloud Architecture &amp;{' '}
            <span className="bg-gradient-to-r from-sky-300 via-indigo-200 to-purple-300 bg-clip-text text-transparent">
              Cost Optimization
            </span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-200/90 xl:text-base">
            Sign in to model 24-hour traffic curves, compare ABES Cloud Rate
            Card options, simulate elastic scaling, and manage saved scenarios.
          </p>

          <div className="mt-8 space-y-3">
            {[
              'Deterministic service & deployment recommendations',
              'Full 5-option monthly cost breakdown (Compute, Storage, Egress)',
              '24-hour elasticity simulator with 1-hour scale-up lag analysis',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-xs font-medium text-indigo-100 backdrop-blur-xs"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-300/80">
          CloudWise · Smart Cloud Service Recommendation &amp; Cost Optimization
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex flex-col items-center text-center lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 shadow-lg shadow-indigo-900/30">
              <Cloud className="h-6 w-6 text-white" />
            </div>
            <div className="mt-3 text-xl font-bold tracking-tight text-slate-900">
              CloudWise
            </div>
            <div className="text-xs font-medium text-indigo-600">
              ABES Hackathon 2026 · Problem 2
            </div>
          </div>

          {/* Login Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Sign in to CloudWise
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your email and password to access the dashboard.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="demo@cloudwise.dev"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            {/* Demo Credentials Box */}
            <div className="mt-6 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  <KeyRound className="h-3.5 w-3.5" />
                  Demo Credentials
                </div>
                <button
                  type="button"
                  onClick={handleFillDemo}
                  className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 shadow-xs ring-1 ring-inset ring-indigo-200 transition hover:bg-indigo-600 hover:text-white hover:ring-indigo-600"
                >
                  Use Demo Account
                </button>
              </div>

              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-inset ring-indigo-100">
                  <div className="min-w-0">
                    <span className="text-slate-500">Email: </span>
                    <code className="font-semibold text-slate-900">
                      {DEMO_EMAIL}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('email', DEMO_EMAIL)}
                    aria-label="Copy demo email"
                    className="ml-2 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                  >
                    {copiedField === 'email' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-inset ring-indigo-100">
                  <div className="min-w-0">
                    <span className="text-slate-500">Password: </span>
                    <code className="font-semibold text-slate-900">
                      {DEMO_PASSWORD}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('password', DEMO_PASSWORD)}
                    aria-label="Copy demo password"
                    className="ml-2 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                  >
                    {copiedField === 'password' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500">
            Secure session protected via HttpOnly signed cookie · Zero external AI APIs
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
