// src/components/ThemeToggleButton.tsx
import React from 'react';
import { IconButton, Tooltip } from '@mui/material';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import { useThemeMode } from '../hooks/useThemeMode';

const ThemeToggleButton: React.FC = () => {
  const { mode, tokens, toggleTheme } = useThemeMode();
  const label = mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode';

  return (
    <Tooltip title={label}>
      <IconButton
        onClick={toggleTheme}
        aria-label={label}
        sx={{
          width: 40,
          height: 40,
          borderRadius: '12px',
          border: `1px solid ${tokens.line}`,
          bgcolor: tokens.panel,
          color: tokens.ink,
          '&:hover': {
            bgcolor: tokens.wash,
            borderColor: tokens.brandBlue,
          },
        }}
      >
        {mode === 'light' ? (
          <DarkModeOutlinedIcon fontSize="small" />
        ) : (
          <LightModeOutlinedIcon fontSize="small" />
        )}
      </IconButton>
    </Tooltip>
  );
};

export default ThemeToggleButton;
