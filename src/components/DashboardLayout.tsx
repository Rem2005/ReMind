// src/components/DashboardLayout.tsx
import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useThemeMode } from '../hooks/useThemeMode';
import { MOTION } from '../theme/tokens';
import BrandMark from './BrandMark';
import ThemeToggleButton from './ThemeToggleButton';

const SIDEBAR_WIDTH = 256;

export interface DashboardNavItem<T extends string> {
  text: string;
  icon: React.ReactElement;
  view: T;
}

interface DashboardLayoutProps<T extends string> {
  title: string;
  sectionLabel?: string;
  userInitials?: string;
  navItems: DashboardNavItem<T>[];
  activeView: T;
  onSelectView: (view: T) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

function DashboardLayout<T extends string>({
  title,
  sectionLabel = 'WORKSPACE',
  userInitials = 'RM',
  navItems,
  activeView,
  onSelectView,
  onLogout,
  children,
}: DashboardLayoutProps<T>) {
  const { tokens } = useThemeMode();

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100dvh',
        bgcolor: tokens.canvas,
        color: tokens.ink,
      }}
    >
      {/* Desktop Sidebar Rail */}
      <Box
        component="aside"
        aria-label="Workspace navigation"
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          width: SIDEBAR_WIDTH,
          flexShrink: 0,
          bgcolor: tokens.panel,
          borderRight: `1px solid ${tokens.line}`,
          position: 'sticky',
          top: 0,
          height: '100dvh',
          px: 2,
          py: 2.5,
        }}
      >
        <Box sx={{ px: 1, pb: 3 }}>
          <BrandMark to="/" />
        </Box>

        <Typography
          variant="overline"
          sx={{
            px: 1.5,
            mb: 1,
            fontSize: '0.6875rem',
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: tokens.muted,
          }}
        >
          {sectionLabel}
        </Typography>

        <List
          disablePadding
          sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}
        >
          {navItems.map((item) => {
            const selected = activeView === item.view;
            return (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  selected={selected}
                  onClick={() => onSelectView(item.view)}
                  sx={{
                    minHeight: 44,
                    borderRadius: '12px',
                    px: 1.5,
                    color: selected ? tokens.accent : tokens.ink,
                    bgcolor: selected ? tokens.wash : 'transparent',
                    transition: `background-color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}, color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}`,
                    '&:hover': {
                      bgcolor: tokens.wash,
                    },
                    '&.Mui-selected': {
                      bgcolor: tokens.wash,
                      '&:hover': {
                        bgcolor: tokens.wash,
                      },
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 34,
                      color: selected ? tokens.accent : tokens.muted,
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.text}
                    primaryTypographyProps={{
                      fontSize: '0.875rem',
                      fontWeight: selected ? 600 : 500,
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>

        <Box
          sx={{
            pt: 2,
            borderTop: `1px solid ${tokens.line}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.5,
          }}
        >
          <Button
            component={RouterLink}
            to="/"
            startIcon={<HomeOutlinedIcon fontSize="small" />}
            sx={{
              justifyContent: 'flex-start',
              color: tokens.muted,
              px: 1.5,
              '&:hover': { bgcolor: tokens.wash, color: tokens.ink },
            }}
          >
            Back to home
          </Button>
          <Button
            onClick={onLogout}
            startIcon={<LogoutIcon fontSize="small" />}
            sx={{
              justifyContent: 'flex-start',
              color: tokens.ink,
              px: 1.5,
              '&:hover': { bgcolor: tokens.wash },
            }}
          >
            Logout
          </Button>
        </Box>
      </Box>

      {/* Main Content Area */}
      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Top Workspace Header */}
        <Box
          component="header"
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            bgcolor: tokens.panel,
            borderBottom: `1px solid ${tokens.line}`,
            px: { xs: 2, sm: 3.5 },
            py: 1.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
              <Box sx={{ display: { xs: 'inline-flex', md: 'none' } }}>
                <BrandMark to="/" size="sm" />
              </Box>
              <Typography
                variant="subtitle1"
                noWrap
                sx={{
                  display: { xs: 'none', md: 'block' },
                  fontWeight: 600,
                  color: tokens.ink,
                }}
              >
                {title}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ThemeToggleButton />
              <Button
                variant="outlined"
                size="small"
                onClick={onLogout}
                startIcon={<LogoutIcon fontSize="small" />}
                sx={{
                  display: { xs: 'inline-flex', md: 'none' },
                  minHeight: 40,
                  px: 1.5,
                }}
              >
                Logout
              </Button>
              <Avatar
                aria-label="User profile"
                sx={{
                  width: 38,
                  height: 38,
                  bgcolor: tokens.wash,
                  color: tokens.accent,
                  border: `1px solid ${tokens.line}`,
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                }}
              >
                {userInitials}
              </Avatar>
            </Box>
          </Box>

          {/* Mobile Compact Pill Navigation (mirrors Figma responsive workspace) */}
          <Box
            component="nav"
            aria-label="Workspace mobile navigation"
            sx={{
              display: { xs: 'flex', md: 'none' },
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            {navItems.map((item) => {
              const selected = activeView === item.view;
              return (
                <Button
                  key={item.text}
                  size="small"
                  onClick={() => onSelectView(item.view)}
                  startIcon={item.icon}
                  sx={{
                    minHeight: 38,
                    px: 1.5,
                    borderRadius: '10px',
                    bgcolor: selected ? tokens.wash : 'transparent',
                    color: selected ? tokens.accent : tokens.ink,
                    border: `1px solid ${selected ? tokens.brandBlue : tokens.line}`,
                    fontWeight: selected ? 600 : 500,
                  }}
                >
                  {item.text}
                </Button>
              );
            })}
          </Box>
        </Box>

        {/* Scrollable Workspace Content */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            width: '100%',
            maxWidth: 1120,
            mx: 'auto',
            px: { xs: 2, sm: 3.5, lg: 4.5 },
            py: { xs: 2.5, sm: 3.5 },
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}

export default DashboardLayout;
