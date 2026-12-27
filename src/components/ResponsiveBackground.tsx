// src/components/ResponsiveBackground.tsx
import React from 'react';
import { Box, type SxProps, type Theme } from '@mui/material';

interface ResponsiveBackgroundProps {
  webpSrcSet: string;
  fallbackSrc: string;
  fetchPriority?: 'high' | 'low' | 'auto';
  sx?: SxProps<Theme>;
}

const ResponsiveBackground: React.FC<ResponsiveBackgroundProps> = ({
  webpSrcSet,
  fallbackSrc,
  fetchPriority = 'auto',
  sx,
}) => (
  <Box
    aria-hidden="true"
    sx={{
      position: 'absolute',
      inset: 0,
      zIndex: -1,
      overflow: 'hidden',
      pointerEvents: 'none',
      ...sx,
    }}
  >
    <picture style={{ display: 'block', width: '100%', height: '100%' }}>
      <source type="image/webp" srcSet={webpSrcSet} sizes="100vw" />
      <img
        src={fallbackSrc}
        alt=""
        width={1920}
        height={1080}
        decoding="async"
        fetchPriority={fetchPriority}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          display: 'block',
        }}
      />
    </picture>
  </Box>
);

export default ResponsiveBackground;
