// src/components/RouteFallback.tsx
import React from 'react';
import { Box, CircularProgress } from '@mui/material';

const RouteFallback: React.FC = () => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
    }}
  >
    <CircularProgress aria-label="Loading page" />
  </Box>
);

export default RouteFallback;
