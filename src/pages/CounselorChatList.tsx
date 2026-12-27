// src/pages/CounselorChatList.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Card,
  CardContent,
  CircularProgress,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
  styled,
} from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useAuth } from '../hooks/useAuth';
import { useThemeMode } from '../hooks/useThemeMode';
import { subscribeCounselorChats } from '../services/chatService';
import { subscribeUserPresence } from '../services/presenceService';
import type { ChatListItem } from '../types/domain';
import { getInitials } from '../utils/initials';

const StyledBadge = styled(Badge)(({ theme }) => ({
  '& .MuiBadge-badge': {
    backgroundColor: '#2f8f5b',
    color: '#2f8f5b',
    boxShadow: `0 0 0 2px ${theme.palette.background.paper}`,
    '&::after': {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      borderRadius: '50%',
      animation: 'ripple 1.4s infinite ease-in-out',
      border: '1px solid currentColor',
      content: '""',
    },
  },
  '@keyframes ripple': {
    '0%': { transform: 'scale(.85)', opacity: 1 },
    '100%': { transform: 'scale(2.2)', opacity: 0 },
  },
}));

const CounselorChatList: React.FC = () => {
  const { user } = useAuth();
  const { tokens } = useThemeMode();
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
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
          Client messages
        </Typography>
        <Typography variant="body2" sx={{ color: tokens.muted }}>
          Select a conversation to reply or start a one-on-one video call.
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      {chats.length === 0 ? (
        <Card>
          <CardContent sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.75 }}>
              You have no active chats yet.
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.muted }}>
              When a user starts a chat with you, it will appear here.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Card sx={{ overflow: 'hidden' }}>
          <List disablePadding>
            {chats.map((chat, index) => (
              <ListItem
                key={chat.id}
                disablePadding
                divider={index < chats.length - 1}
                sx={{ borderColor: tokens.line }}
                secondaryAction={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pr: 1 }}>
                    {chat.unreadCount > 0 && (
                      <Badge badgeContent={chat.unreadCount} color="error" />
                    )}
                    <ChevronRightIcon fontSize="small" sx={{ color: tokens.muted }} />
                  </Box>
                }
              >
                <ListItemButton
                  onClick={() => handleOpenChat(chat.id, chat.clientName)}
                  sx={{ py: 1.75, px: 2.5 }}
                >
                  <StyledBadge
                    overlap="circular"
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    variant="dot"
                    invisible={!onlineByUserId[chat.clientId]}
                    sx={{ mr: 2 }}
                  >
                    <Avatar
                      sx={{
                        width: 42,
                        height: 42,
                        bgcolor: tokens.wash,
                        color: tokens.accent,
                        fontWeight: 700,
                        fontSize: '0.875rem',
                      }}
                    >
                      {getInitials(chat.clientName, 'U')}
                    </Avatar>
                  </StyledBadge>
                  <ListItemText
                    primary={`Chat with ${chat.clientName}`}
                    secondary={chat.lastMessage}
                    primaryTypographyProps={{ fontWeight: 600, fontSize: '0.95rem' }}
                    secondaryTypographyProps={{
                      noWrap: true,
                      fontSize: '0.84rem',
                      fontWeight: chat.unreadCount > 0 ? 600 : 400,
                      color: chat.unreadCount > 0 ? tokens.ink : tokens.muted,
                    }}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Card>
      )}
    </Box>
  );
};

export default CounselorChatList;
