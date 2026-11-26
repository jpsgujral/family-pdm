const API_BASE_STORAGE_KEY = 'pdm_api_base_url';
const TOKEN_STORAGE_KEY = 'pdm_auth_token';

export function getApiBaseUrl(): string {
  return localStorage.getItem(API_BASE_STORAGE_KEY) || import.meta.env.VITE_API_BASE_URL || '';
}

export function setApiBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    localStorage.setItem(API_BASE_STORAGE_KEY, cleaned);
  } else {
    localStorage.removeItem(API_BASE_STORAGE_KEY);
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function buildApiUrl(path: string): string {
  const base = getApiBaseUrl();
  return `${base}${path}`;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(buildApiUrl(path), {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message =
      res.status >= 500
        ? `Backend server unreachable (${res.status}). Make sure "npm run dev" is running in the project root.`
        : `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}
