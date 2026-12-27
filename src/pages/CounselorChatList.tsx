// src/pages/CounselorChatList.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Box,
  CircularProgress,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Paper,
  Typography,
  styled,
} from '@mui/material';
import { useAuth } from '../hooks/useAuth';
import { subscribeCounselorChats } from '../services/chatService';
import { subscribeUserPresence } from '../services/presenceService';
import type { ChatListItem } from '../types/domain';

const StyledBadge = styled(Badge)(({ theme }) => ({
  '& .MuiBadge-badge': {
    backgroundColor: '#44b700',
    color: '#44b700',
    boxShadow: `0 0 0 2px ${theme.palette.background.paper}`,
    '&::after': {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      borderRadius: '50%',
      animation: 'ripple 1.2s infinite ease-in-out',
      border: '1px solid currentColor',
      content: '""',
    },
  },
  '@keyframes ripple': {
    '0%': { transform: 'scale(.8)', opacity: 1 },
    '100%': { transform: 'scale(2.4)', opacity: 0 },
  },
}));

const CounselorChatList: React.FC = () => {
  const { user } = useAuth();
  const [chats, setChats] = useState<ChatListItem[]>([]);
  const [onlineByUserId, setOnlineByUserId] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const presenceUnsubsRef = useRef<Map<string, () => void>>(new Map());
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeCounselorChats(
      user.uid,
      ({ chats: nextChats }) => {
        setChats(nextChats);
        setLoading(false);
      },
      () => {
        setError('Failed to load chats.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    const activeSubs = presenceUnsubsRef.current;
    const nextClientIds = new Set(chats.map((chat) => chat.clientId));

    // Unsubscribe removed client presence listeners.
    for (const [clientId, unsub] of activeSubs.entries()) {
      if (!nextClientIds.has(clientId)) {
        unsub();
        activeSubs.delete(clientId);
      }
    }

    // Subscribe only newly appearing clients to prevent listener churn on message updates.
    for (const clientId of nextClientIds) {
      if (!activeSubs.has(clientId)) {
        const unsub = subscribeUserPresence(clientId, (isOnline) => {
          setOnlineByUserId((prev) =>
            prev[clientId] === isOnline ? prev : { ...prev, [clientId]: isOnline }
          );
        });
        activeSubs.set(clientId, unsub);
      }
    }
  }, [chats]);

  useEffect(() => {
    const activeSubs = presenceUnsubsRef.current;
    return () => {
      for (const unsub of activeSubs.values()) {
        unsub();
      }
      activeSubs.clear();
    };
  }, []);

  const handleOpenChat = (chatId: string, clientName: string) => {
    navigate(`/counselor-chat/${chatId}`, { state: { clientName } });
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
        My Chats
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {chats.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography>You have no active chats yet.</Typography>
          <Typography color="text.secondary">
            When a user starts a chat with you, it will appear here.
          </Typography>
        </Paper>
      ) : (
        <List component={Paper}>
          {chats.map((chat) => (
            <ListItem
              key={chat.id}
              disablePadding
              divider
              secondaryAction={
                chat.unreadCount > 0 ? (
                  <Badge badgeContent={chat.unreadCount} color="error" />
                ) : null
              }
            >
              <ListItemButton onClick={() => handleOpenChat(chat.id, chat.clientName)}>
                <StyledBadge
                  overlap="circular"
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  variant="dot"
                  invisible={!onlineByUserId[chat.clientId]}
                >
                  <ListItemText
                    primary={`Chat with ${chat.clientName}`}
                    secondary={chat.lastMessage}
                    secondaryTypographyProps={{
                      noWrap: true,
                      style: {
                        fontWeight: chat.unreadCount > 0 ? 'bold' : 'normal',
                        color: chat.unreadCount > 0 ? 'text.primary' : 'text.secondary',
                      },
                    }}
                  />
                </StyledBadge>
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default CounselorChatList;
