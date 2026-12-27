// src/contexts/themeContextInstance.ts
import { createContext } from 'react';
import type { ReMindPaletteTokens, ThemeMode } from '../theme/tokens';

export interface ThemeContextValue {
  mode: ThemeMode;
  tokens: ReMindPaletteTokens;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
