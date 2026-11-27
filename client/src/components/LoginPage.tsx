import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ShieldCheck, Server, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildApiUrl, getApiBaseUrl, setApiBaseUrl } from '../lib/api';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            ux_mode?: 'popup' | 'redirect';
            login_uri?: string;
            callback?: (resp: { credential: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export function LoginPage() {
  const { authConfig, loginWithGoogleCredential, loginDemo } = useAuth();
  const [error, setError] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const authErr = params.get('auth_error') || '';
    if (authErr) {
      params.delete('auth_error');
      const nextUrl = params.toString() ? `${window.location.pathname}?${params.toString()}` : window.location.pathname;
      window.history.replaceState({}, '', nextUrl);
    }
    return authErr;
  });
  const [busy, setBusy] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState(getApiBaseUrl());
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!authConfig.googleClientId || !googleBtnRef.current) return;

    const useRedirect = Capacitor.isNativePlatform() || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: authConfig.googleClientId,
        ux_mode: useRedirect ? 'redirect' : 'popup',
        ...(useRedirect
          ? {
              login_uri: (() => {
                const p = buildApiUrl('/api/auth/google/redirect');
                return p.startsWith('http') ? p : `${window.location.origin}${p}`;
              })(),
            }
          : {
              callback: async (response) => {
                setError('');
                setBusy(true);
                try {
                  await loginWithGoogleCredential(response.credential);
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              },
            }),
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 300,
        text: 'signin_with',
      });
      return true;
    };

    if (!initGoogle()) {
      const timer = setInterval(() => {
        if (initGoogle()) clearInterval(timer);
      }, 300);
      return () => clearInterval(timer);
    }
  }, [authConfig.googleClientId, loginWithGoogleCredential]);

  const handleDemoLogin = async () => {
    setError('');
    setBusy(true);
    try {
      await loginDemo();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveServerUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setApiBaseUrl(serverUrl);
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">FamilyVault PDM</h1>
          <p className="text-sm text-slate-500">
            Securely manage family passports, licences, insurance policies &amp; automated renewal reminders.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          {authConfig.googleClientId ? (
            <div className="flex flex-col items-center gap-2">
              <div ref={googleBtnRef} className="min-h-[44px] flex items-center justify-center" />
              <p className="text-xs text-slate-400 text-center">
                Only authorized family Google accounts can access this vault.
              </p>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
              <p className="font-semibold">Google OAuth not configured yet</p>
              <p>
                Add <code className="bg-amber-100 px-1 rounded">GOOGLE_CLIENT_ID</code> in{' '}
                <code className="bg-amber-100 px-1 rounded">server/.env</code> to enable Google Sign-In.
              </p>
            </div>
          )}

          {authConfig.allowDemoLogin && (
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={busy}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {busy ? 'Signing in...' : 'Continue as Family Admin (Demo)'}
            </button>
          )}
        </div>

        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowServerConfig(!showServerConfig)}
            className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1.5 mx-auto cursor-pointer"
          >
            <Server className="w-3.5 h-3.5" />
            {showServerConfig ? 'Hide Server URL Settings' : 'Mobile / Custom Server URL'}
          </button>

          {showServerConfig && (
            <form onSubmit={handleSaveServerUrl} className="mt-3 space-y-2">
              <input
                type="url"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="http://192.168.1.100:4000"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="w-full py-2 text-xs font-semibold bg-slate-800 text-white rounded-lg hover:bg-slate-900 cursor-pointer"
              >
                Save Server URL &amp; Reload
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
