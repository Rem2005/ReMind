// src/pages/CounselorListComponent.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useAuth } from '../hooks/useAuth';
import { useThemeMode } from '../hooks/useThemeMode';
import { ensureCounselorChat } from '../services/chatService';
import { listListedCounselors } from '../services/counselorService';
import type { Counselor } from '../types/domain';
import { getInitials } from '../utils/initials';

const CounselorListComponent: React.FC = () => {
  const { user } = useAuth();
  const { tokens } = useThemeMode();
  const [counselors, setCounselors] = useState<Counselor[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatCreationError, setChatCreationError] = useState<string | null>(null);
  const [isCreatingChatId, setIsCreatingChatId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const fetchCounselors = async () => {
      try {
        const list = await listListedCounselors();
        if (active) setCounselors(list);
      } catch {
        if (active) {
          setChatCreationError('Could not load counselors. Please check your Firestore rules.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchCounselors();
    return () => {
      active = false;
    };
  }, []);

  const handleStartChat = async (counselorId: string, counselorName: string) => {
    if (!user) return;
    setIsCreatingChatId(counselorId);
    setChatCreationError(null);

    try {
      const chatId = await ensureCounselorChat({
        userId: user.uid,
        counselorId,
        counselorName,
      });
      navigate(`/chat/${chatId}`, {
        state: { recipientName: counselorName || 'Unknown Counselor' },
      });
    } catch {
      setChatCreationError('Failed to start chat. Please try again.');
    } finally {
      setIsCreatingChatId(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
          Find a Counselor
        </Typography>
        <Typography variant="body2" sx={{ color: tokens.muted }}>
          Select a verified recovery counsellor to start or continue a private conversation.
        </Typography>
      </Box>

      {chatCreationError && <Alert severity="error">{chatCreationError}</Alert>}

      {counselors.length === 0 ? (
        <Card>
          <CardContent sx={{ p: 4, textAlign: 'center' }}>
            <Typography sx={{ color: tokens.muted }}>
              No counselors are currently listed.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2.5}>
          {counselors.map((counselor) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={counselor.id}>
              <Card sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <CardContent sx={{ flexGrow: 1, p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                    <Avatar
                      sx={{
                        width: 48,
                        height: 48,
                        bgcolor: tokens.wash,
                        color: tokens.accent,
                        fontWeight: 700,
                      }}
                    >
                      {getInitials(counselor.name, 'C')}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="h6" noWrap sx={{ fontWeight: 700 }}>
                        {counselor.name}
                      </Typography>
                      {counselor.specialization && (
                        <Chip
                          label={counselor.specialization}
                          size="small"
                          sx={{
                            mt: 0.5,
                            bgcolor: tokens.wash,
                            color: tokens.accent,
                            fontWeight: 600,
                            fontSize: '0.725rem',
                          }}
                        />
                      )}
                    </Box>
                  </Box>
                  <Typography variant="body2" sx={{ color: tokens.muted, lineHeight: 1.6 }}>
                    {counselor.bio}
                  </Typography>
                </CardContent>
                <Box sx={{ px: 3, pb: 3, position: 'relative' }}>
                  <Button
                    fullWidth
                    variant="contained"
                    disabled={isCreatingChatId === counselor.id}
                    endIcon={
                      isCreatingChatId === counselor.id ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : (
                        <ArrowForwardIcon fontSize="small" />
                      )
                    }
                    onClick={() => void handleStartChat(counselor.id, counselor.name)}
                  >
                    Start Chat
                  </Button>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default CounselorListComponent;
