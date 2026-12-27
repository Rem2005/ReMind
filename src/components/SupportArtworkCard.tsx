// src/components/SupportArtworkCard.tsx
import React from 'react';
import { Box, Typography } from '@mui/material';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { useThemeMode } from '../hooks/useThemeMode';

interface SupportArtworkCardProps {
  compact?: boolean;
}

const SupportArtworkCard: React.FC<SupportArtworkCardProps> = ({ compact = false }) => {
  const { mode, tokens } = useThemeMode();

  return (
    <Box
      sx={{
        position: 'relative',
        borderRadius: '16px',
        overflow: 'hidden',
        aspectRatio: compact ? '16 / 12' : '4 / 3.4',
        minHeight: compact ? 240 : { xs: 250, md: 360 },
        width: '100%',
        background:
          mode === 'dark'
            ? 'linear-gradient(160deg, #5d83ab 0%, #3d638c 55%, #274463 100%)'
            : 'linear-gradient(160deg, #bfd5eb 0%, #adc9e5 55%, #99bada 100%)',
        border: `1px solid ${tokens.line}`,
        boxShadow: tokens.shadowElevated,
      }}
    >
      <svg
        viewBox="0 0 600 480"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      >
        <defs>
          <radialGradient id="remindHorizonGlow" cx="56%" cy="38%" r="36%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#eaf3fb" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#d5e6f5" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="335" cy="180" r="165" fill="none" stroke="#ffffff" strokeOpacity="0.22" />
        <circle cx="335" cy="180" r="220" fill="none" stroke="#ffffff" strokeOpacity="0.14" />
        <ellipse
          cx="330"
          cy="176"
          rx="185"
          ry="92"
          transform="rotate(-14 330 176)"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.2"
        />

        <circle cx="335" cy="180" r="130" fill="url(#remindHorizonGlow)" />
        <circle cx="335" cy="180" r="88" fill="#f7fbff" fillOpacity="0.88" />

        {/* Subtle guiding stars */}
        <path
          d="M110 105l3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8ZM495 135l3.5 9.5 9.5 3.5-9.5 3.5-3.5 9.5-3.5-9.5-9.5-3.5 9.5-3.5 3.5-9.5Z"
          fill="#ffffff"
          fillOpacity="0.7"
        />
        <circle cx="176" cy="198" r="2.2" fill="#ffffff" fillOpacity="0.65" />
        <circle cx="445" cy="86" r="2.2" fill="#ffffff" fillOpacity="0.65" />
        <circle cx="242" cy="88" r="1.8" fill="#ffffff" fillOpacity="0.55" />

        {/* Layered ocean horizon contours */}
        <path
          d="M0 328C88 286 186 292 280 326C374 360 478 242 600 284V480H0V328Z"
          fill="#7fa8d2"
          fillOpacity="0.85"
        />
        <path
          d="M0 356C116 320 218 358 332 346C442 334 516 286 600 318V480H0V356Z"
          fill="#6495c8"
          fillOpacity="0.9"
        />
        <path
          d="M0 390C132 362 246 410 384 374C488 346 544 352 600 368V480H0V390Z"
          fill="#4b79ab"
        />
        <path
          d="M0 426C146 408 264 434 402 414C498 400 554 406 600 418V480H0V426Z"
          fill="#315d89"
        />
        <path
          d="M0 356C116 320 218 358 332 346C442 334 516 286 600 318"
          fill="none"
          stroke="#d5e6f5"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <path
          d="M0 390C132 362 246 410 384 374C488 346 544 352 600 368"
          fill="none"
          stroke="#eaf3fb"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
      </svg>

      {/* Calm caption card */}
      <Box
        sx={{
          position: 'absolute',
          left: { xs: 16, sm: 24 },
          bottom: { xs: 16, sm: 24 },
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 2,
          py: 1.5,
          borderRadius: '14px',
          bgcolor: mode === 'dark' ? 'rgba(24, 42, 61, 0.92)' : 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(8px)',
          border: `1px solid ${tokens.line}`,
          boxShadow: tokens.shadowElevated,
          maxWidth: 'calc(100% - 32px)',
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: '10px',
            bgcolor: tokens.wash,
            color: tokens.accent,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <FavoriteBorderIcon fontSize="small" />
        </Box>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.ink, lineHeight: 1.25 }}>
            One step at a time
          </Typography>
          <Typography variant="caption" sx={{ color: tokens.muted, display: 'block', mt: 0.2 }}>
            Support at your pace.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default SupportArtworkCard;
