import { createContext } from 'react';
import type { AuthenticateDTO } from '../models';

export interface AuthContextValue {
  authenticated: boolean;
  userLogin: string | null;
  login: (credentials: AuthenticateDTO) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
