// src/hooks/useThemeMode.ts
import { useContext } from 'react';
import { ThemeContext, type ThemeContextValue } from '../contexts/themeContextInstance';
import { LIGHT_TOKENS } from '../theme/tokens';

const FALLBACK_THEME_VALUE: ThemeContextValue = {
  mode: 'light',
  tokens: LIGHT_TOKENS,
  toggleTheme: () => undefined,
  setMode: () => undefined,
};

export function useThemeMode(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  // Return light defaults gracefully if a component renders outside AppThemeProvider in isolated tests.
  return ctx ?? FALLBACK_THEME_VALUE;
}
