import type { JwtPayload } from '../models';

const TOKEN_KEY = 'supermarket-auth-token';
export const AUTH_SESSION_EVENT = 'supermarket-auth-session-changed';

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - (normalized.length % 4)) % 4);
  return decodeURIComponent(
    atob(normalized + padding)
      .split('')
      .map((character) => `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`)
      .join(''),
  );
}

export function decodeToken(token: string): JwtPayload | null {
  try {
    const payload = JSON.parse(decodeBase64Url(token.split('.')[1])) as Partial<JwtPayload>;
    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') return null;
    return payload as JwtPayload;
  } catch {
    return null;
  }
}

export function isTokenExpired(payload: JwtPayload): boolean {
  return payload.exp * 1000 <= Date.now();
}

export function getStoredSession(): { token: string; payload: JwtPayload } | null {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  const payload = decodeToken(token);
  if (!payload || isTokenExpired(payload)) {
    clearStoredSession();
    return null;
  }

  return { token, payload };
}

export function getValidToken(): string | null {
  return getStoredSession()?.token ?? null;
}

export function storeSession(token: string): JwtPayload {
  const payload = decodeToken(token);
  if (!payload || isTokenExpired(payload)) {
    throw new Error('O servidor retornou uma sessão inválida ou expirada.');
  }

  sessionStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
  return payload;
}

export function clearStoredSession(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
}
