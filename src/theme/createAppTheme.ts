// src/theme/createAppTheme.ts
import { createTheme, type Theme } from '@mui/material/styles';
import { FONT_BODY, FONT_DISPLAY, getPaletteTokens, MOTION, RADII, type ThemeMode } from './tokens';

export function createAppTheme(mode: ThemeMode): Theme {
  const tokens = getPaletteTokens(mode);

  return createTheme({
    palette: {
      mode,
      primary: {
        main: tokens.action,
        contrastText: tokens.onAction,
      },
      secondary: {
        main: tokens.brandBlue,
        contrastText: '#ffffff',
      },
      background: {
        default: tokens.canvas,
        paper: tokens.panel,
      },
      text: {
        primary: tokens.ink,
        secondary: tokens.muted,
      },
      divider: tokens.line,
    },
    shape: {
      borderRadius: RADII.control,
    },
    typography: {
      fontFamily: FONT_BODY,
      h1: {
        fontFamily: FONT_DISPLAY,
        fontWeight: 800,
        letterSpacing: '-0.035em',
        lineHeight: 1.08,
      },
      h2: {
        fontFamily: FONT_DISPLAY,
        fontWeight: 700,
        letterSpacing: '-0.03em',
        lineHeight: 1.15,
      },
      h3: {
        fontFamily: FONT_DISPLAY,
        fontWeight: 700,
        letterSpacing: '-0.025em',
        lineHeight: 1.2,
      },
      h4: {
        fontFamily: FONT_DISPLAY,
        fontWeight: 700,
        letterSpacing: '-0.025em',
        lineHeight: 1.22,
      },
      h5: {
        fontFamily: FONT_DISPLAY,
        fontWeight: 700,
        letterSpacing: '-0.02em',
      },
      h6: {
        fontFamily: FONT_DISPLAY,
        fontWeight: 600,
        letterSpacing: '-0.015em',
      },
      button: {
        fontFamily: FONT_BODY,
        fontWeight: 600,
        textTransform: 'none',
        letterSpacing: '-0.01em',
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: tokens.canvas,
            color: tokens.ink,
            fontFamily: FONT_BODY,
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            minHeight: 44,
            borderRadius: RADII.control,
            paddingLeft: 18,
            paddingRight: 18,
            fontSize: '0.875rem',
            fontWeight: 600,
            transition: `background-color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}, border-color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}, transform ${MOTION.pressDurationMs}ms ${MOTION.easeOut}`,
            '&:active:not(:disabled)': {
              transform: 'scale(0.98)',
            },
            '&:focus-visible': {
              outline: `2px solid ${tokens.brandBlue}`,
              outlineOffset: '2px',
            },
          },
          sizeSmall: {
            minHeight: 36,
            paddingLeft: 14,
            paddingRight: 14,
          },
          sizeLarge: {
            minHeight: 48,
            paddingLeft: 22,
            paddingRight: 22,
            fontSize: '0.9375rem',
          },
          containedPrimary: {
            backgroundColor: tokens.action,
            color: tokens.onAction,
            '&:hover': {
              backgroundColor: mode === 'dark' ? '#b9d6f2' : '#274d73',
            },
          },
          outlined: {
            borderColor: tokens.line,
            backgroundColor: tokens.panel,
            color: tokens.ink,
            '&:hover': {
              borderColor: tokens.brandBlue,
              backgroundColor: tokens.wash,
            },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            minWidth: 40,
            minHeight: 40,
            borderRadius: RADII.control,
            transition: `background-color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}, transform ${MOTION.pressDurationMs}ms ${MOTION.easeOut}`,
            '&:active': {
              transform: 'scale(0.96)',
            },
            '&:focus-visible': {
              outline: `2px solid ${tokens.brandBlue}`,
              outlineOffset: '2px',
            },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundColor: tokens.panel,
            backgroundImage: 'none',
            borderRadius: RADII.card,
            border: `1px solid ${tokens.line}`,
            boxShadow: tokens.shadowCard,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: RADII.control,
            backgroundColor: tokens.panel,
            minHeight: 48,
            fontSize: '0.9375rem',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: tokens.line,
              transition: `border-color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}`,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: tokens.brandBlue,
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: tokens.action,
              borderWidth: '2px',
            },
          },
          input: {
            '&::placeholder': {
              color: tokens.muted,
              opacity: 0.9,
            },
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: RADII.control,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: RADII.card,
            border: `1px solid ${tokens.line}`,
            boxShadow: tokens.shadowElevated,
          },
        },
      },
    },
  });
}
