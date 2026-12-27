// src/components/BrandMark.tsx
import React from 'react';
import { Box, Typography } from '@mui/material';
import { Link as RouterLink, useInRouterContext } from 'react-router-dom';
import { useThemeMode } from '../hooks/useThemeMode';
import { FONT_DISPLAY } from '../theme/tokens';

interface BrandMarkProps {
  to?: string;
  size?: 'sm' | 'md';
}

const BrandMark: React.FC<BrandMarkProps> = ({ to = '/', size = 'md' }) => {
  const { tokens } = useThemeMode();
  const inRouter = useInRouterContext();
  const badgePx = size === 'sm' ? 32 : 36;
  const wordmarkSize = size === 'sm' ? '1.25rem' : '1.4375rem';

  const content = (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.25,
        textDecoration: 'none',
        color: tokens.ink,
        userSelect: 'none',
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          width: badgePx,
          height: badgePx,
          borderRadius: '11px',
          bgcolor: '#315d89',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          boxShadow: '0 2px 6px rgba(32, 59, 89, 0.16)',
        }}
      >
        <svg
          width={size === 'sm' ? 18 : 20}
          height={size === 'sm' ? 18 : 20}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 20.25s-6.75-4.35-8.65-8.43C1.87 8.63 3.74 5 7.22 5c2.02 0 3.55 1.07 4.78 2.58C13.23 6.07 14.76 5 16.78 5c3.48 0 5.35 3.63 3.87 6.82-1.9 4.08-8.65 8.43-8.65 8.43Z"
            stroke="#ffffff"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 12.25h2.2l1.2-2.25 1.9 4 1.35-1.75H16.5"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Box>
      <Typography
        component="span"
        sx={{
          fontFamily: FONT_DISPLAY,
          fontWeight: 800,
          fontSize: wordmarkSize,
          letterSpacing: '-0.055em',
          lineHeight: 1,
          color: tokens.ink,
        }}
      >
        ReMind
        <Box component="span" sx={{ color: tokens.brandBlue }}>
          .
        </Box>
      </Typography>
    </Box>
  );

  if (!to || !inRouter) {
    return to ? (
      <Box
        component="a"
        href={to}
        sx={{
          display: 'inline-flex',
          textDecoration: 'none',
          borderRadius: '10px',
          '&:focus-visible': {
            outline: `2px solid ${tokens.brandBlue}`,
            outlineOffset: '3px',
          },
        }}
      >
        {content}
      </Box>
    ) : (
      content
    );
  }

  return (
    <Box
      component={RouterLink}
      to={to}
      sx={{
        display: 'inline-flex',
        textDecoration: 'none',
        borderRadius: '10px',
        '&:focus-visible': {
          outline: `2px solid ${tokens.brandBlue}`,
          outlineOffset: '3px',
        },
      }}
    >
      {content}
    </Box>
  );
};

export default BrandMark;
