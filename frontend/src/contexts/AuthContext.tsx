import { useEffect, useState, type ReactNode } from 'react';
import { authApi } from '../api/auth.api';
import type { AuthenticateDTO, JwtPayload } from '../models';
import {
  AUTH_SESSION_EVENT,
  clearStoredSession,
  getStoredSession,
  storeSession,
} from '../utils/auth';
import { AuthContext } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<JwtPayload | null>(() => getStoredSession()?.payload ?? null);

  useEffect(() => {
    const syncSession = () => setPayload(getStoredSession()?.payload ?? null);
    window.addEventListener(AUTH_SESSION_EVENT, syncSession);
    window.addEventListener('storage', syncSession);
    return () => {
      window.removeEventListener(AUTH_SESSION_EVENT, syncSession);
      window.removeEventListener('storage', syncSession);
    };
  }, []);

  useEffect(() => {
    if (!payload) return;
    const remaining = payload.exp * 1000 - Date.now();
    const timer = window.setTimeout(() => {
      clearStoredSession();
      setPayload(null);
    }, Math.max(remaining, 0));
    return () => window.clearTimeout(timer);
  }, [payload]);

  const login = async (credentials: AuthenticateDTO) => {
    const { token } = await authApi.login(credentials);
    setPayload(storeSession(token));
  };

  const logout = () => {
    clearStoredSession();
    setPayload(null);
  };

  return (
    <AuthContext.Provider
      value={{ authenticated: !!payload, userLogin: payload?.sub ?? null, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
