import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getAuthToken, setAuthToken } from '../lib/api';
import type { User } from '../types';

interface AuthConfig {
  googleClientId: string;
  allowDemoLogin: boolean;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  authConfig: AuthConfig;
  loginWithGoogleCredential: (credential: string) => Promise<void>;
  loginDemo: (email?: string, name?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authConfig, setAuthConfig] = useState<AuthConfig>({ googleClientId: '', allowDemoLogin: true });

  useEffect(() => {
    let active = true;
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('auth_token');
      if (urlToken) {
        setAuthToken(urlToken);
        params.delete('auth_token');
        const nextUrl = params.toString() ? `${window.location.pathname}?${params.toString()}` : window.location.pathname;
        window.history.replaceState({}, '', nextUrl);
      }

      try {
        const cfg = await apiFetch<AuthConfig>('/api/auth/config');
        if (active) setAuthConfig(cfg);
      } catch {
        // ignore if server unreachable initially
      }

      const token = getAuthToken();
      if (token) {
        try {
          const data = await apiFetch<{ user: User }>('/api/auth/me');
          if (active) setUser(data.user);
        } catch {
          setAuthToken(null);
        }
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const loginWithGoogleCredential = async (credential: string) => {
    const data = await apiFetch<{ token: string; user: User }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
    setAuthToken(data.token);
    setUser(data.user);
  };

  const loginDemo = async (email?: string, name?: string) => {
    const data = await apiFetch<{ token: string; user: User }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ email, name }),
    });
    setAuthToken(data.token);
    setUser(data.user);
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, authConfig, loginWithGoogleCredential, loginDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
