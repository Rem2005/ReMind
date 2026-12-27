// src/components/RouteFallback.tsx
import React from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useThemeMode } from '../hooks/useThemeMode';

const RouteFallback: React.FC = () => {
  const { tokens } = useThemeMode();

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 1.5,
        minHeight: '100dvh',
        bgcolor: tokens.canvas,
        color: tokens.ink,
      }}
    >
      <CircularProgress aria-label="Loading page" size={28} />
      <Typography variant="body2" sx={{ color: tokens.muted }}>
        Preparing your space...
      </Typography>
    </Box>
  );
};

export default RouteFallback;
