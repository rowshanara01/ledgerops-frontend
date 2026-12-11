import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import type { AuthStatus, UserProfile } from '../shared/schemas.ts';
import { api, ApiClientError } from '../lib/api.ts';

interface AuthGateProps {
  authStatus: AuthStatus;
  initialTab?: 'login' | 'register';
  initialMessage?: string | null;
  onBackToHome: () => void;
  onAuthenticated: (token: string, user: UserProfile) => void;
}

type AuthTab = 'login' | 'register' | 'passcode';

export function AuthGate({
  authStatus,
  initialTab = 'login',
  initialMessage,
  onBackToHome,
  onAuthenticated,
}: AuthGateProps) {
  const [tab, setTab] = useState<AuthTab>(authStatus.needsBootstrap ? 'register' : initialTab);
  const [name, setName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeTab: AuthTab = authStatus.needsBootstrap && tab === 'login' ? 'register' : tab;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      let res: { token: string; user: UserProfile };
      if (activeTab === 'register') {
        const cleanedWorkspace = workspaceName.trim() || undefined;
        if (authStatus.needsBootstrap) {
          res = await api.bootstrapAdmin({
            name,
            email,
            password,
            workspaceName: cleanedWorkspace,
          });
        } else {
          res = await api.registerStaff({
            name,
            email,
            password,
            workspaceName: cleanedWorkspace,
          });
        }
      } else if (activeTab === 'passcode') {
        res = await api.loginPasscode(passcode);
      } else {
        res = await api.login({ email, password });
      }
      onAuthenticated(res.token, res.user);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to reach server. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-4">
          <button
            type="button"
            onClick={onBackToHome}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            ← Back to Home
          </button>
        </div>

        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white">
            <Lock className="h-5 w-5 text-blue-700" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">LedgerOps</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Sign in or register an account to access inventory, invoices, and customer credit records.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {!authStatus.needsBootstrap && (
            <div className="mb-5 flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError(null);
                }}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setError(null);
                }}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
              {authStatus.envPasscodeConfigured && (
                <button
                  type="button"
                  onClick={() => {
                    setTab('passcode');
                    setError(null);
                  }}
                  className={`flex-1 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    activeTab === 'passcode'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Passcode
                </button>
              )}
            </div>
          )}

          {authStatus.needsBootstrap && (
            <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
                <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
                First-Run Admin Registration
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                Register the first workspace administrator account below. Every newly registered
                business gets its own isolated workspace so records stay private.
              </p>
            </div>
          )}

          {!authStatus.needsBootstrap && activeTab === 'register' && (
            <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
              Registering creates your own isolated business workspace—your inventory, customers,
              and orders are strictly private to your account and invited team members.
            </div>
          )}

          {initialMessage && !error && (
            <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
              {initialMessage}
            </div>
          )}

          {error && (
            <div
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {activeTab === 'register' && (
              <>
                <div>
                  <label htmlFor="gate-name" className="mb-1.5 block text-xs font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="gate-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nadia Karim"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gate-workspace"
                    className="mb-1.5 block text-xs font-medium text-slate-700"
                  >
                    Business / Workspace Name <span className="text-slate-400">(Optional)</span>
                  </label>
                  <input
                    id="gate-workspace"
                    type="text"
                    maxLength={80}
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="e.g. Rahman Hardware Ltd."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </>
            )}

            {activeTab !== 'passcode' ? (
              <>
                <div>
                  <label htmlFor="gate-email" className="mb-1.5 block text-xs font-medium text-slate-700">
                    Work Email
                  </label>
                  <input
                    id="gate-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="gate-password" className="mb-1.5 block text-xs font-medium text-slate-700">
                    Password
                  </label>
                  <input
                    id="gate-password"
                    type="password"
                    required
                    minLength={activeTab === 'login' ? 1 : 8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={activeTab === 'login' ? 'Enter your password' : 'Minimum 8 characters'}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="gate-passcode" className="mb-1.5 block text-xs font-medium text-slate-700">
                  Administrator Passcode
                </label>
                <input
                  id="gate-passcode"
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter server passcode"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : activeTab === 'register'
                  ? authStatus.needsBootstrap
                    ? 'Register & Claim Admin Account'
                    : 'Create Account & Enter Dashboard'
                  : 'Sign In to Dashboard'}
            </button>
          </form>

          {!authStatus.needsBootstrap && activeTab === 'login' && (
            <p className="mt-4 text-center text-xs text-slate-500">
              Don&apos;t have an account yet?{' '}
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setError(null);
                }}
                className="font-medium text-blue-700 hover:underline"
              >
                Register first
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
