import { createContext } from 'react';
import type { Theme } from '@mui/material';

export interface ThemeConfig {
  name: string;
  mode: 'light' | 'dark';
  primary: string;
  secondary: string;
  bg: string;
}

export interface ThemeContextValue {
  theme: Theme;
  themeName: string;
  themeOptions: ThemeConfig[];
  setTheme: (name: string) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);
