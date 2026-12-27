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
import { useAuth } from '../hooks/useAuth';
import { saveCounselorProfile } from '../services/counselorService';

interface CounselorProfileFormProps {
  onProfileComplete: () => void;
}

const CounselorProfileForm: React.FC<CounselorProfileFormProps> = ({ onProfileComplete }) => {
  const { user } = useAuth();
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
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, textAlign: 'center' }}>
        <Card>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h4" gutterBottom>
              Complete Your Profile
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 4 }}>
              Fill out your details to get listed and start connecting with users.
            </Typography>
            {error && (
              <Alert severity="error" sx={{ mb: 2, textAlign: 'left' }}>
                {error}
              </Alert>
            )}
            <Box component="form" onSubmit={handleSubmit}>
              <TextField
                label="Your Specialization (e.g., Anxiety, Family Therapy)"
                variant="outlined"
                fullWidth
                required
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                sx={{ mb: 2 }}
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
              <Button type="submit" variant="contained" size="large" disabled={loading}>
                {loading ? <CircularProgress size={24} /> : 'Get Listed and Go to Dashboard'}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
};

export default CounselorProfileForm;
