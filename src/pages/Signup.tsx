// src/pages/Signup.tsx
import React, { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Grid,
  IconButton,
  InputAdornment,
  Link,
  TextField,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import BrandMark from '../components/BrandMark';
import SupportArtworkCard from '../components/SupportArtworkCard';
import ThemeToggleButton from '../components/ThemeToggleButton';
import { useThemeMode } from '../hooks/useThemeMode';
import { mapAuthError, signupUser } from '../services/authService';

const Signup: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { tokens } = useThemeMode();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await signupUser({ name, email, password });
      navigate('/user-dashboard');
    } catch (err: unknown) {
      setError(mapAuthError(err, 'An unexpected error occurred.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        bgcolor: tokens.canvas,
        color: tokens.ink,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Bar */}
      <Box
        component="header"
        sx={{
          bgcolor: tokens.panel,
          borderBottom: `1px solid ${tokens.line}`,
          px: { xs: 2.5, sm: 4.5, lg: 8 },
          py: 1.75,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <BrandMark to="/" />
        <ThemeToggleButton />
      </Box>

      {/* Split Content */}
      <Container
        component="main"
        maxWidth={false}
        sx={{
          maxWidth: 1200,
          flexGrow: 1,
          display: 'flex',
          alignItems: 'center',
          py: { xs: 4, md: 6 },
          px: { xs: 2.5, sm: 4.5 },
        }}
      >
        <Grid container spacing={{ xs: 4, md: 7 }} alignItems="center" sx={{ width: '100%' }}>
          <Grid size={{ xs: 12, md: 6 }} sx={{ display: { xs: 'none', md: 'block' } }}>
            <SupportArtworkCard compact />
            <Typography variant="h5" sx={{ mt: 3, mb: 0.75, fontWeight: 700 }}>
              Make a little space for yourself.
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.muted }}>
              You don&apos;t need to know what to say before reaching out.
            </Typography>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Box
              sx={{
                maxWidth: 460,
                mx: { xs: 'auto', md: 0 },
                ml: { md: 'auto' },
                p: { xs: 3, sm: 4 },
                bgcolor: tokens.panel,
                borderRadius: '16px',
                border: `1px solid ${tokens.line}`,
                boxShadow: tokens.shadowCard,
              }}
            >
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: '12px',
                  bgcolor: tokens.wash,
                  color: tokens.accent,
                  display: 'grid',
                  placeItems: 'center',
                  mb: 2,
                }}
              >
                <FavoriteBorderIcon fontSize="small" />
              </Box>

              <Typography component="h1" variant="h4" sx={{ mb: 1, fontWeight: 700 }}>
                Find your space
              </Typography>
              <Typography variant="body2" sx={{ color: tokens.muted, mb: 2.5 }}>
                Create an individual support account to connect privately with a counsellor.
              </Typography>

              <Box component="form" onSubmit={handleSignup} noValidate>
                {error && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                  </Alert>
                )}

                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="name"
                  label="Full Name"
                  name="name"
                  placeholder="Riley Morgan"
                  autoComplete="name"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                />

                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="email"
                  label="Email Address"
                  name="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />

                <TextField
                  margin="normal"
                  required
                  fullWidth
                  name="password"
                  label="Password"
                  placeholder="At least 6 characters"
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label={showPassword ? 'Hide secret' : 'Toggle visibility'}
                            onClick={() => setShowPassword((prev) => !prev)}
                            edge="end"
                          >
                            {showPassword ? (
                              <VisibilityOffOutlinedIcon fontSize="small" />
                            ) : (
                              <VisibilityOutlinedIcon fontSize="small" />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <Typography
                  variant="caption"
                  sx={{ display: 'block', mt: 1.25, color: tokens.muted }}
                >
                  Counselor accounts are verified and provisioned by an administrator.
                </Typography>

                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  size="large"
                  disabled={loading}
                  endIcon={!loading ? <ArrowForwardIcon fontSize="small" /> : undefined}
                  sx={{ mt: 2.5, mb: 2.5 }}
                >
                  {loading ? <CircularProgress size={22} color="inherit" /> : 'Sign Up'}
                </Button>

                <Typography variant="body2" align="center" sx={{ color: tokens.muted }}>
                  Already have an account?{' '}
                  <Link
                    component={RouterLink}
                    to="/login"
                    underline="hover"
                    sx={{ fontWeight: 600, color: tokens.accent }}
                  >
                    Log in
                  </Link>
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default Signup;
