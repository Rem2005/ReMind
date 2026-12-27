// src/pages/UserDashboard.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  CircularProgress,
  Grid,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import ChatRoom from '../components/ChatRoom';
import DashboardLayout, { type DashboardNavItem } from '../components/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { useThemeMode } from '../hooks/useThemeMode';
import { logoutUser } from '../services/authService';
import { subscribeUserChats } from '../services/chatService';
import type { UserChatListItem, UserProfile } from '../types/domain';
import { getInitials } from '../utils/initials';
import CounselorListComponent from './CounselorListComponent';
import ResourcesPage from './ResourcesPage';

type UserView = 'dashboard' | 'chat' | 'messages' | 'report' | 'resources';

function formatTodayLabel(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

interface DashboardHomeProps {
  profile: UserProfile | null;
  fallbackEmail?: string | null;
  conversations: UserChatListItem[];
  onSelectView: (view: UserView) => void;
  onOpenChat: (chat: UserChatListItem) => void;
}

const DashboardHome: React.FC<DashboardHomeProps> = ({
  profile,
  fallbackEmail,
  conversations,
  onSelectView,
  onOpenChat,
}) => {
  const { tokens } = useThemeMode();
  const displayName = profile?.name || profile?.email || fallbackEmail || 'User';

  const quickActions = [
    {
      title: 'Connect with a counsellor',
      subtitle: 'Browse verified counsellors',
      icon: <ChatBubbleOutlineOutlinedIcon fontSize="small" />,
      view: 'chat' as const,
    },
    {
      title: 'Continue a conversation',
      subtitle:
        conversations.length > 0
          ? `${conversations.length} active conversation${conversations.length === 1 ? '' : 's'}`
          : 'Open private messages',
      icon: <ForumOutlinedIcon fontSize="small" />,
      view: 'messages' as const,
    },
    {
      title: 'Recovery resources',
      subtitle: 'Read at your own pace',
      icon: <LibraryBooksOutlinedIcon fontSize="small" />,
      view: 'resources' as const,
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Figma Soft-Blue Welcome Banner with Concentric Circle Motif */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '16px',
          bgcolor: tokens.wash,
          border: `1px solid ${tokens.line}`,
          p: { xs: 3, sm: 4 },
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            right: { xs: -60, sm: -20 },
            top: '50%',
            transform: 'translateY(-50%)',
            width: 240,
            height: 240,
            pointerEvents: 'none',
            opacity: 0.45,
          }}
        >
          <svg viewBox="0 0 240 240" width="240" height="240" fill="none">
            <circle cx="140" cy="120" r="36" fill={tokens.brandBlue} fillOpacity="0.22" />
            <circle cx="140" cy="120" r="68" stroke={tokens.brandBlue} strokeOpacity="0.35" />
            <circle cx="140" cy="120" r="102" stroke={tokens.brandBlue} strokeOpacity="0.22" />
          </svg>
        </Box>

        <Typography
          variant="caption"
          sx={{ fontWeight: 600, color: tokens.accent, display: 'block', mb: 0.75 }}
        >
          {formatTodayLabel()}
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, position: 'relative' }}>
          Welcome, {displayName}!
        </Typography>
        <Typography
          variant="body1"
          sx={{ color: tokens.muted, maxWidth: '58ch', position: 'relative' }}
        >
          You can pick up a conversation, connect with a counsellor, or simply read recovery guides
          at your own pace.
        </Typography>
      </Box>

      {/* 3 Quick Action Cards */}
      <Grid container spacing={2.5}>
        {quickActions.map((item) => (
          <Grid size={{ xs: 12, md: 4 }} key={item.title}>
            <Card sx={{ height: '100%' }}>
              <CardActionArea
                onClick={() => onSelectView(item.view)}
                sx={{
                  height: '100%',
                  p: 2.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75, minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: '12px',
                      bgcolor: tokens.wash,
                      color: tokens.accent,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {item.icon}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: tokens.ink }}>
                      {item.title}
                    </Typography>
                    <Typography variant="caption" sx={{ color: tokens.muted, display: 'block' }}>
                      {item.subtitle}
                    </Typography>
                  </Box>
                </Box>
                <ChevronRightIcon fontSize="small" sx={{ color: tokens.muted, flexShrink: 0 }} />
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Bottom 2-Column Overview Grid */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  mb: 2,
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Your conversations
                </Typography>
                <Button
                  size="small"
                  endIcon={<ArrowForwardIcon fontSize="small" />}
                  onClick={() => onSelectView('messages')}
                >
                  Open chat
                </Button>
              </Box>

              {conversations.length === 0 ? (
                <Box
                  sx={{
                    p: 2.5,
                    borderRadius: '12px',
                    border: `1px solid ${tokens.line}`,
                    bgcolor: tokens.canvas,
                  }}
                >
                  <Typography variant="body2" sx={{ color: tokens.muted, mb: 1.5 }}>
                    No conversations yet. Connect with a verified counsellor whenever you feel
                    ready.
                  </Typography>
                  <Button variant="outlined" size="small" onClick={() => onSelectView('chat')}>
                    Find a Counselor
                  </Button>
                </Box>
              ) : (
                <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {conversations.slice(0, 3).map((chat) => (
                    <ListItem key={chat.id} disablePadding>
                      <ListItemButton
                        onClick={() => onOpenChat(chat)}
                        sx={{
                          borderRadius: '12px',
                          border: `1px solid ${tokens.line}`,
                          bgcolor: tokens.canvas,
                          px: 2,
                          py: 1.25,
                        }}
                      >
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            mr: 1.5,
                            bgcolor: tokens.wash,
                            color: tokens.accent,
                            fontSize: '0.8rem',
                            fontWeight: 700,
                          }}
                        >
                          {getInitials(chat.counselorName, 'C')}
                        </Avatar>
                        <ListItemText
                          primary={chat.counselorName}
                          secondary={chat.lastMessage}
                          primaryTypographyProps={{ fontWeight: 600, fontSize: '0.9rem' }}
                          secondaryTypographyProps={{ noWrap: true, fontSize: '0.8125rem' }}
                        />
                        {chat.unreadCount > 0 && (
                          <Badge badgeContent={chat.unreadCount} color="error" sx={{ mr: 1 }} />
                        )}
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>
                Self-Condition Report
              </Typography>
              <Typography variant="body2" sx={{ color: tokens.muted, lineHeight: 1.65 }}>
                Daily mood tracking is not yet available in this release. Use Chat or Resources in
                the sidebar to connect with a counsellor or read recovery guides.
              </Typography>
              <Button variant="contained" disabled sx={{ mt: 2.5 }}>
                Mood Tracking Coming Soon
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

const ReportComponent: React.FC = () => {
  const { tokens } = useThemeMode();
  return (
    <Card>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }} gutterBottom>
          Your Progress
        </Typography>
        <Typography variant="body2" sx={{ color: tokens.muted }}>
          Mood tracking and personal progress charts are not yet available in this release.
        </Typography>
      </CardContent>
    </Card>
  );
};

interface MessagesWorkspaceProps {
  conversations: UserChatListItem[];
  onFindCounselor: () => void;
  onOpenStandalone: (chat: UserChatListItem) => void;
}

const MessagesWorkspace: React.FC<MessagesWorkspaceProps> = ({
  conversations,
  onFindCounselor,
  onOpenStandalone,
}) => {
  const { tokens } = useThemeMode();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(conversations[0]?.id ?? null);

  const activeChat = conversations.find((c) => c.id === selectedChatId) ?? conversations[0] ?? null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
          Private messages
        </Typography>
        <Typography variant="body2" sx={{ color: tokens.muted }}>
          Take your time and share only what you&apos;re comfortable with.
        </Typography>
      </Box>

      {conversations.length === 0 ? (
        <Card>
          <CardContent sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
              No conversations yet
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.muted, mb: 2.5 }}>
              Start a one-on-one chat with a verified counsellor from the Counselling tab.
            </Typography>
            <Button variant="contained" onClick={onFindCounselor}>
              Browse Counsellors
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card sx={{ overflow: 'hidden' }}>
          <Grid container sx={{ minHeight: { md: 560 } }}>
            {/* Left Conversation List */}
            <Grid
              size={{ xs: 12, md: 4 }}
              sx={{
                borderRight: { md: `1px solid ${tokens.line}` },
                borderBottom: { xs: `1px solid ${tokens.line}`, md: 'none' },
                p: 2,
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 700, px: 1, mb: 1.5 }}>
                Conversations
              </Typography>
              <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                {conversations.map((chat) => {
                  const selected = activeChat?.id === chat.id;
                  return (
                    <ListItem key={chat.id} disablePadding>
                      <ListItemButton
                        selected={selected}
                        onClick={() => setSelectedChatId(chat.id)}
                        sx={{
                          borderRadius: '12px',
                          bgcolor: selected ? tokens.wash : 'transparent',
                          '&.Mui-selected': { bgcolor: tokens.wash },
                        }}
                      >
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            mr: 1.5,
                            bgcolor: selected ? tokens.panel : tokens.wash,
                            color: tokens.accent,
                            fontSize: '0.8rem',
                            fontWeight: 700,
                          }}
                        >
                          {getInitials(chat.counselorName, 'C')}
                        </Avatar>
                        <ListItemText
                          primary={chat.counselorName}
                          secondary={chat.lastMessage}
                          primaryTypographyProps={{ fontWeight: 600, fontSize: '0.875rem' }}
                          secondaryTypographyProps={{ noWrap: true, fontSize: '0.8rem' }}
                        />
                        {chat.unreadCount > 0 && (
                          <Badge badgeContent={chat.unreadCount} color="error" sx={{ mr: 1 }} />
                        )}
                      </ListItemButton>
                    </ListItem>
                  );
                })}
              </List>
            </Grid>

            {/* Right Active Thread */}
            <Grid size={{ xs: 12, md: 8 }} sx={{ height: { xs: 560, md: 600 } }}>
              {activeChat ? (
                <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Box
                    sx={{
                      px: 2,
                      pt: 1.25,
                      display: 'flex',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <Button size="small" onClick={() => onOpenStandalone(activeChat)}>
                      Open full screen
                    </Button>
                  </Box>
                  <Box sx={{ flexGrow: 1, minHeight: 0 }}>
                    <ChatRoom
                      chatId={activeChat.id}
                      role="user"
                      initialPeerName={activeChat.counselorName}
                      embedded
                    />
                  </Box>
                </Box>
              ) : null}
            </Grid>
          </Grid>
        </Card>
      )}
    </Box>
  );
};

const UserDashboard: React.FC = () => {
  const { user, profile, loading } = useAuth();
  const [activeView, setActiveView] = useState<UserView>('dashboard');
  const [conversations, setConversations] = useState<UserChatListItem[]>([]);
  const [chatError, setChatError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      setConversations([]);
      return;
    }

    const unsubscribe = subscribeUserChats(
      user.uid,
      (items) => {
        setConversations(items);
        setChatError(null);
      },
      () => {
        setChatError('Unable to load your conversations right now.');
      }
    );

    return () => unsubscribe();
  }, [user]);

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  const handleOpenChat = (chat: UserChatListItem) => {
    navigate(`/chat/${chat.id}`, {
      state: { recipientName: chat.counselorName },
    });
  };

  const totalUnread = conversations.reduce((sum, chat) => sum + chat.unreadCount, 0);

  const navItems: DashboardNavItem<UserView>[] = [
    { text: 'Dashboard', icon: <DashboardOutlinedIcon fontSize="small" />, view: 'dashboard' },
    { text: 'Chat', icon: <ChatBubbleOutlineOutlinedIcon fontSize="small" />, view: 'chat' },
    {
      text: 'Messages',
      icon: (
        <Badge badgeContent={totalUnread} color="error">
          <ForumOutlinedIcon fontSize="small" />
        </Badge>
      ),
      view: 'messages',
    },
    { text: 'My Reports', icon: <AssessmentOutlinedIcon fontSize="small" />, view: 'report' },
    { text: 'Resources', icon: <LibraryBooksOutlinedIcon fontSize="small" />, view: 'resources' },
  ];

  const renderActiveView = () => {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      );
    }
    switch (activeView) {
      case 'dashboard':
        return (
          <DashboardHome
            profile={profile}
            fallbackEmail={user?.email}
            conversations={conversations}
            onSelectView={setActiveView}
            onOpenChat={handleOpenChat}
          />
        );
      case 'chat':
        return <CounselorListComponent />;
      case 'messages':
        return (
          <MessagesWorkspace
            conversations={conversations}
            onFindCounselor={() => setActiveView('chat')}
            onOpenStandalone={handleOpenChat}
          />
        );
      case 'resources':
        return <ResourcesPage />;
      case 'report':
        return <ReportComponent />;
      default:
        return (
          <DashboardHome
            profile={profile}
            fallbackEmail={user?.email}
            conversations={conversations}
            onSelectView={setActiveView}
            onOpenChat={handleOpenChat}
          />
        );
    }
  };

  return (
    <DashboardLayout
      title="My support"
      sectionLabel="MY SUPPORT"
      userInitials={getInitials(profile?.name || profile?.email || user?.email, 'U')}
      navItems={navItems}
      activeView={activeView}
      onSelectView={setActiveView}
      onLogout={() => void handleLogout()}
    >
      {chatError && (
        <Alert severity="warning" onClose={() => setChatError(null)} sx={{ mb: 2.5 }}>
          {chatError}
        </Alert>
      )}
      {renderActiveView()}
    </DashboardLayout>
  );
};

export default UserDashboard;
