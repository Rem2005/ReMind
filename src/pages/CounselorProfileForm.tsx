// src/pages/CounselorProfileForm.tsx
import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  TextField,
  Typography,
} from '@mui/material';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import BrandMark from '../components/BrandMark';
import ThemeToggleButton from '../components/ThemeToggleButton';
import { useAuth } from '../hooks/useAuth';
import { useThemeMode } from '../hooks/useThemeMode';
import { saveCounselorProfile } from '../services/counselorService';

interface CounselorProfileFormProps {
  onProfileComplete: () => void;
}

const CounselorProfileForm: React.FC<CounselorProfileFormProps> = ({ onProfileComplete }) => {
  const { user } = useAuth();
  const { tokens } = useThemeMode();
  const [specialization, setSpecialization] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      await saveCounselorProfile({
        uid: user.uid,
        fallbackName: user.email || 'Counselor',
        specialization,
        bio,
      });
      onProfileComplete();
    } catch {
      setError('Failed to save profile. Please verify your counselor permissions and try again.');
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

      <Container maxWidth="sm" sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', py: 5 }}>
        <Card sx={{ width: '100%' }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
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
              <VerifiedUserOutlinedIcon fontSize="small" />
            </Box>

            <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
              Complete Your Profile
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.muted, mb: 3 }}>
              Fill out your details to get listed and start connecting with people seeking support.
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit}>
              <TextField
                label="Your Specialization (e.g., Disaster Trauma, Anxiety)"
                variant="outlined"
                fullWidth
                required
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                sx={{ mb: 2.5 }}
              />
              <TextField
                label="Short Bio"
                variant="outlined"
                fullWidth
                required
                multiline
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                sx={{ mb: 3 }}
              />
              <Button type="submit" variant="contained" size="large" fullWidth disabled={loading}>
                {loading ? (
                  <CircularProgress size={22} color="inherit" />
                ) : (
                  'Get Listed and Go to Dashboard'
                )}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default CounselorProfileForm;
