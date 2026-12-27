// src/components/ChatRoom.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SendIcon from '@mui/icons-material/Send';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth';
import { useThemeMode } from '../hooks/useThemeMode';
import {
  CHAT_PAGE_SIZE,
  fetchOlderChatMessages,
  markChatRead,
  mergeChatMessages,
  sendChatMessage,
  subscribeChatThread,
  subscribeRecentChatMessages,
} from '../services/chatService';
import type { AppRole, ChatMessage } from '../types/domain';
import BrandMark from './BrandMark';
import ThemeToggleButton from './ThemeToggleButton';
import VideoCallPanel from './VideoCallPanel';
import { getInitials } from '../utils/initials';

interface ChatRoomProps {
  chatId: string | undefined;
  role: AppRole;
  initialPeerName?: string;
  onBack?: () => void;
  embedded?: boolean;
  peerOnline?: boolean;
}

function formatMessageTime(ts: ChatMessage['timestamp']): string | null {
  if (!ts) return null;
  if (typeof (ts as { toDate?: () => Date }).toDate === 'function') {
    const date = (ts as { toDate: () => Date }).toDate();
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  if (ts instanceof Date) {
    return ts.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return null;
}

const ChatRoom: React.FC<ChatRoomProps> = ({
  chatId,
  role,
  initialPeerName,
  onBack,
  embedded = false,
  peerOnline,
}) => {
  const { user } = useAuth();
  const { tokens } = useThemeMode();
  const fallbackPeerName = role === 'counselor' ? 'Client' : 'Counselor';
  const [peerName, setPeerName] = useState(initialPeerName || fallbackPeerName);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const oldestCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const initializedCursorRef = useRef(false);
  const lastNewestIdRef = useRef<string | null>(null);

  useEffect(() => {
    setPeerName(initialPeerName || fallbackPeerName);
  }, [initialPeerName, fallbackPeerName]);

  useEffect(() => {
    setMessages([]);
    setLoadingMessages(true);
    setLoadingOlder(false);
    setHasMoreOlder(false);
    oldestCursorRef.current = null;
    initializedCursorRef.current = false;
    lastNewestIdRef.current = null;

    if (!user || !chatId) {
      setLoadingMessages(false);
      return;
    }

    const unsubThread = subscribeChatThread(
      chatId,
      (chat) => {
        if (!chat) return;
        const peerUid = chat.participants.find((p) => p !== user.uid);
        if (peerUid && chat.participantNames?.[peerUid]) {
          setPeerName(chat.participantNames[peerUid]);
        }
      },
      () => setError('Failed to load chat details.')
    );

    void markChatRead(chatId, role).catch(() => undefined);

    const unsubMessages = subscribeRecentChatMessages(
      chatId,
      CHAT_PAGE_SIZE,
      (page) => {
        if (!initializedCursorRef.current) {
          oldestCursorRef.current = page.oldestDoc;
          setHasMoreOlder(page.hasMore);
          initializedCursorRef.current = true;
        }
        setMessages((prev) => mergeChatMessages(prev, page.messages));
        setLoadingMessages(false);
      },
      () => {
        setError('Failed to load messages.');
        setLoadingMessages(false);
      }
    );

    return () => {
      unsubThread();
      unsubMessages();
    };
  }, [chatId, role, user]);

  useEffect(() => {
    const newestId = messages.length > 0 ? messages[messages.length - 1].id : null;
    if (newestId && newestId !== lastNewestIdRef.current) {
      lastNewestIdRef.current = newestId;
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  if (!user || !chatId) {
    return (
      <Box sx={{ p: 3, textAlign: 'center', color: tokens.muted }}>
        <Typography variant="h6">Please log in and select a valid chat to continue.</Typography>
      </Box>
    );
  }

  const handleLoadOlder = async () => {
    if (!oldestCursorRef.current || loadingOlder) return;
    setLoadingOlder(true);
    try {
      setError(null);
      const olderPage = await fetchOlderChatMessages(
        chatId,
        oldestCursorRef.current,
        CHAT_PAGE_SIZE
      );
      if (olderPage.oldestDoc) {
        oldestCursorRef.current = olderPage.oldestDoc;
      }
      setHasMoreOlder(olderPage.hasMore);
      setMessages((prev) => mergeChatMessages(olderPage.messages, prev));
    } catch {
      setError('Failed to load older messages. Please try again.');
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const pendingText = newMessage.trim();
    if (!pendingText) return;

    const rawText = newMessage;
    setNewMessage('');
    try {
      setError(null);
      await sendChatMessage({
        chatId,
        senderId: user.uid,
        senderRole: role,
        text: rawText,
      });
    } catch {
      setNewMessage((prev) => prev || rawText);
      setError('Failed to send message. Please try again.');
    }
  };

  const statusText =
    peerOnline === true
      ? 'Online'
      : peerOnline === false
        ? 'Offline'
        : 'One-on-one private conversation';

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: embedded ? '100%' : '100dvh',
        bgcolor: embedded ? 'transparent' : tokens.canvas,
        color: tokens.ink,
      }}
    >
      {/* Standalone Route Top Header */}
      {!embedded && (
        <Box
          component="header"
          sx={{
            bgcolor: tokens.panel,
            borderBottom: `1px solid ${tokens.line}`,
            px: { xs: 2, sm: 4 },
            py: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            {onBack && (
              <IconButton
                edge="start"
                aria-label="Back to dashboard"
                onClick={onBack}
                sx={{
                  border: `1px solid ${tokens.line}`,
                  bgcolor: tokens.panel,
                  color: tokens.ink,
                  '&:hover': { bgcolor: tokens.wash },
                }}
              >
                <ArrowBackIcon fontSize="small" />
              </IconButton>
            )}
            <BrandMark size="sm" to="/" />
          </Box>
          <ThemeToggleButton />
        </Box>
      )}

      {/* Main Conversation Container */}
      <Box
        sx={{
          flexGrow: 1,
          minHeight: 0,
          width: '100%',
          maxWidth: embedded ? 'none' : 980,
          mx: 'auto',
          px: embedded ? 0 : { xs: 1.5, sm: 3 },
          py: embedded ? 0 : { xs: 1.5, sm: 2.5 },
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {error && (
          <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 1.5 }}>
            {error}
          </Alert>
        )}

        <Paper
          elevation={0}
          sx={{
            flexGrow: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            bgcolor: tokens.panel,
            borderRadius: embedded ? 0 : '16px',
            border: embedded ? 'none' : `1px solid ${tokens.line}`,
            boxShadow: embedded ? 'none' : tokens.shadowCard,
            overflow: 'hidden',
          }}
        >
          {/* Thread Header */}
          <Box
            sx={{
              px: { xs: 2, sm: 3 },
              py: 1.75,
              borderBottom: `1px solid ${tokens.line}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  bgcolor: tokens.wash,
                  color: tokens.accent,
                  fontWeight: 700,
                  fontSize: '0.875rem',
                }}
              >
                {getInitials(peerName, 'RM')}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="subtitle1"
                  noWrap
                  sx={{ fontWeight: 700, color: tokens.ink, lineHeight: 1.25 }}
                >
                  Chat with {peerName}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.25 }}>
                  {peerOnline !== undefined && (
                    <Box
                      component="span"
                      sx={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        bgcolor: peerOnline ? tokens.online : tokens.muted,
                        display: 'inline-block',
                      }}
                    />
                  )}
                  <Typography variant="caption" sx={{ color: tokens.muted }}>
                    {statusText}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>

          {/* Messages Stream */}
          <Box
            sx={{
              flexGrow: 1,
              minHeight: 0,
              overflowY: 'auto',
              px: { xs: 2, sm: 3 },
              py: 2.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
            }}
          >
            {hasMoreOlder && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => void handleLoadOlder()}
                  disabled={loadingOlder}
                >
                  {loadingOlder ? 'Loading older messages...' : 'Load older messages'}
                </Button>
              </Box>
            )}

            {loadingMessages ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', my: 5 }}>
                <CircularProgress size={24} aria-label="Loading messages" />
              </Box>
            ) : messages.length === 0 ? (
              <Box
                sx={{
                  my: 'auto',
                  mx: 'auto',
                  maxWidth: 360,
                  textAlign: 'center',
                  py: 4,
                  px: 2,
                }}
              >
                <Typography variant="body1" sx={{ fontWeight: 600, mb: 0.5 }}>
                  No messages yet. Start the conversation!
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.muted }}>
                  Take your time and share only what you feel comfortable sharing.
                </Typography>
              </Box>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.senderId === user.uid;
                const formattedTime = formatMessageTime(msg.timestamp);
                return (
                  <Box
                    key={msg.id}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isOwn ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <Box
                      sx={{
                        px: 2,
                        py: 1.25,
                        maxWidth: { xs: '86%', sm: '72%' },
                        wordBreak: 'break-word',
                        borderRadius: isOwn ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        bgcolor: isOwn ? tokens.action : tokens.wash,
                        color: isOwn ? tokens.onAction : tokens.ink,
                        fontSize: '0.9375rem',
                        lineHeight: 1.55,
                      }}
                    >
                      {msg.text}
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{ color: tokens.muted, mt: 0.4, px: 0.5, fontSize: '0.725rem' }}
                    >
                      {isOwn ? 'You' : peerName}
                      {formattedTime ? ` · ${formattedTime}` : ''}
                    </Typography>
                  </Box>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </Box>

          {/* Video Counselling Panel & Message Composer */}
          <Box
            sx={{
              px: { xs: 2, sm: 3 },
              py: 2,
              borderTop: `1px solid ${tokens.line}`,
              bgcolor: tokens.panel,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
            }}
          >
            <VideoCallPanel chatId={chatId} userId={user.uid} peerName={peerName} />

            <Box
              component="form"
              onSubmit={handleSendMessage}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}
            >
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Write a message..."
                inputProps={{ 'aria-label': 'Message input' }}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                endIcon={<SendIcon fontSize="small" />}
                disabled={!newMessage.trim()}
                sx={{ flexShrink: 0 }}
              >
                Send
              </Button>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default ChatRoom;
