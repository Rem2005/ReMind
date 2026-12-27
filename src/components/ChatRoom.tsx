// src/components/ChatRoom.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppBar,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SendIcon from '@mui/icons-material/Send';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth';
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
import VideoCallPanel from './VideoCallPanel';

interface ChatRoomProps {
  chatId: string | undefined;
  role: AppRole;
  initialPeerName?: string;
  onBack?: () => void;
}

const ChatRoom: React.FC<ChatRoomProps> = ({ chatId, role, initialPeerName, onBack }) => {
  const { user } = useAuth();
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
      <Box sx={{ p: 2, textAlign: 'center' }}>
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
    if (!newMessage.trim()) return;

    try {
      setError(null);
      await sendChatMessage({
        chatId,
        senderId: user.uid,
        senderRole: role,
        text: newMessage,
      });
      setNewMessage('');
    } catch {
      setError('Failed to send message. Please try again.');
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          {onBack && (
            <IconButton
              color="inherit"
              edge="start"
              aria-label="Back to dashboard"
              onClick={onBack}
              sx={{ mr: 1 }}
            >
              <ArrowBackIcon />
            </IconButton>
          )}
          <Typography variant="h6">Chat with {peerName}</Typography>
        </Toolbar>
      </AppBar>

      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ m: 2, mb: 0 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column' }}>
        {hasMoreOlder && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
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
          <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
            <CircularProgress size={24} aria-label="Loading messages" />
          </Box>
        ) : messages.length === 0 ? (
          <Typography color="text.secondary" align="center" sx={{ my: 4 }}>
            No messages yet. Start the conversation!
          </Typography>
        ) : (
          messages.map((msg) => (
            <Paper
              key={msg.id}
              sx={{
                p: 1.5,
                mb: 1,
                maxWidth: '70%',
                wordBreak: 'break-word',
                alignSelf: msg.senderId === user.uid ? 'flex-end' : 'flex-start',
                bgcolor: msg.senderId === user.uid ? 'primary.main' : 'grey.300',
                color: msg.senderId === user.uid ? 'primary.contrastText' : 'inherit',
                ml: msg.senderId === user.uid ? 'auto' : 0,
                mr: msg.senderId !== user.uid ? 'auto' : 0,
              }}
            >
              {msg.text}
            </Paper>
          ))
        )}
        <div ref={messagesEndRef} />
      </Box>

      <Box sx={{ p: 2, bgcolor: 'background.paper' }}>
        <VideoCallPanel chatId={chatId} userId={user.uid} />
        <Box component="form" onSubmit={handleSendMessage} sx={{ mt: 2 }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Type a message..."
            inputProps={{ 'aria-label': 'Message input' }}
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            slotProps={{
              input: {
                endAdornment: (
                  <Button
                    type="submit"
                    variant="contained"
                    endIcon={<SendIcon />}
                    disabled={!newMessage.trim()}
                  >
                    Send
                  </Button>
                ),
              },
            }}
          />
        </Box>
      </Box>
    </Box>
  );
};

export default ChatRoom;
