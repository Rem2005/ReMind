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
  CircularProgress,
  Grid,
  Typography,
} from '@mui/material';
import { useAuth } from '../hooks/useAuth';
import { ensureCounselorChat } from '../services/chatService';
import { listListedCounselors } from '../services/counselorService';
import type { Counselor } from '../types/domain';

const CounselorListComponent: React.FC = () => {
  const { user } = useAuth();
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
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Find a Counselor
      </Typography>
      {chatCreationError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {chatCreationError}
        </Alert>
      )}
      {counselors.length === 0 ? (
        <Typography color="text.secondary">No counselors are currently listed.</Typography>
      ) : (
        <Grid container spacing={3}>
          {counselors.map((counselor) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={counselor.id}>
              <Card sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Avatar sx={{ width: 56, height: 56, mb: 2, bgcolor: 'primary.main' }}>
                    {counselor.name.charAt(0)}
                  </Avatar>
                  <Typography variant="h6">{counselor.name}</Typography>
                  <Typography color="text.secondary" gutterBottom>
                    {counselor.specialization}
                  </Typography>
                  <Typography variant="body2">{counselor.bio}</Typography>
                </CardContent>
                <Box sx={{ p: 2, position: 'relative' }}>
                  <Button
                    fullWidth
                    variant="contained"
                    disabled={isCreatingChatId === counselor.id}
                    onClick={() => void handleStartChat(counselor.id, counselor.name)}
                  >
                    Start Chat
                  </Button>
                  {isCreatingChatId === counselor.id && (
                    <CircularProgress
                      size={24}
                      sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        marginTop: '-12px',
                        marginLeft: '-12px',
                      }}
                    />
                  )}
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
