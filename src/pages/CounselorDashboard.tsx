// src/pages/CounselorDashboard.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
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
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import MarkChatReadOutlinedIcon from '@mui/icons-material/MarkChatReadOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import DashboardLayout, { type DashboardNavItem } from '../components/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { useThemeMode } from '../hooks/useThemeMode';
import { logoutUser } from '../services/authService';
import { activateChat, subscribeCounselorChats } from '../services/chatService';
import {
  subscribeCounselorClientCount,
  subscribeCounselorProfile,
} from '../services/counselorService';
import type { Counselor, PendingChatSummary } from '../types/domain';
import { getInitials } from '../utils/initials';
import CounselorChatList from './CounselorChatList';
import CounselorProfileForm from './CounselorProfileForm';

type CounselorView = 'dashboard' | 'chats';

function formatTodayLabel(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

interface DashboardHomeProps {
  counselorData: Counselor;
  clientCount: number;
  totalUnread: number;
  pendingChats: PendingChatSummary[];
  onError: (message: string) => void;
  onSelectView: (view: CounselorView) => void;
}

const DashboardHome: React.FC<DashboardHomeProps> = ({
  counselorData,
  clientCount,
  totalUnread,
  pendingChats,
  onError,
  onSelectView,
}) => {
  const navigate = useNavigate();
  const { tokens } = useThemeMode();

  const handleOpenChat = async (chatId: string, clientName: string) => {
    try {
      await activateChat(chatId);
      navigate(`/counselor-chat/${chatId}`, { state: { clientName } });
    } catch {
      onError('Unable to open chat. Please try again.');
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Figma Soft-Blue Counsellor Banner */}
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
          Welcome back, {counselorData.name}
        </Typography>
        <Typography
          variant="body1"
          sx={{ color: tokens.muted, maxWidth: '58ch', position: 'relative' }}
        >
          Review incoming requests, continue conversations, and stay present for the people you
          support.
        </Typography>
      </Box>

      {/* Summary & Quick Action Row */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.75 }}>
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
                <PeopleOutlineIcon fontSize="small" />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {clientCount}
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.muted }}>
                  Active Clients
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.75 }}>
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
                <AccountCircleOutlinedIcon fontSize="small" />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700 }}>
                  {counselorData.name}
                </Typography>
                <Typography variant="body2" noWrap sx={{ color: tokens.muted }}>
                  {counselorData.specialization || 'Counsellor'}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardActionArea
              onClick={() => onSelectView('chats')}
              sx={{
                height: '100%',
                p: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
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
                  <ChatBubbleOutlineOutlinedIcon fontSize="small" />
                </Box>
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Client messages
                  </Typography>
                  <Typography variant="caption" sx={{ color: tokens.muted }}>
                    {totalUnread > 0 ? `${totalUnread} unread` : 'View all conversations'}
                  </Typography>
                </Box>
              </Box>
              <ChevronRightIcon fontSize="small" sx={{ color: tokens.muted }} />
            </CardActionArea>
          </Card>
        </Grid>
      </Grid>

      {/* Pending Chat Requests */}
      <Card>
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
              Pending Chat Requests
            </Typography>
            <Button
              size="small"
              endIcon={<ArrowForwardIcon fontSize="small" />}
              onClick={() => onSelectView('chats')}
            >
              All chats
            </Button>
          </Box>

          {pendingChats.length === 0 ? (
            <Typography variant="body2" sx={{ color: tokens.muted }}>
              No new requests at the moment.
            </Typography>
          ) : (
            <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {pendingChats.map((chat) => (
                <ListItem key={chat.id} disablePadding>
                  <ListItemButton
                    onClick={() => void handleOpenChat(chat.id, chat.clientName)}
                    sx={{
                      borderRadius: '12px',
                      border: `1px solid ${tokens.line}`,
                      bgcolor: tokens.canvas,
                      px: 2,
                      py: 1.25,
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 42, color: tokens.accent }}>
                      <Badge
                        badgeContent={chat.unreadCount > 0 ? chat.unreadCount : null}
                        color="error"
                      >
                        <MarkChatReadOutlinedIcon fontSize="small" />
                      </Badge>
                    </ListItemIcon>
                    <ListItemText
                      primary={`New request from ${chat.clientName}`}
                      secondary={
                        chat.lastMessage ? `"${chat.lastMessage.text}"` : 'Click to respond'
                      }
                      primaryTypographyProps={{ fontWeight: 600, fontSize: '0.925rem' }}
                      secondaryTypographyProps={{ noWrap: true, fontSize: '0.825rem' }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

const CounselorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [counselorData, setCounselorData] = useState<Counselor | null>(null);
  const [isListed, setIsListed] = useState(false);
  const [clientCount, setClientCount] = useState(0);
  const [pendingChats, setPendingChats] = useState<PendingChatSummary[]>([]);
  const [totalUnread, setTotalUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<CounselorView>('dashboard');
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const unsubProfile = subscribeCounselorProfile(
      user.uid,
      (data) => {
        if (data && data.isListed) {
          setCounselorData(data);
          setIsListed(true);
        } else {
          setCounselorData(null);
          setIsListed(false);
        }
        setLoading(false);
      },
      () => {
        setError('Failed to load counselor profile.');
        setLoading(false);
      }
    );

    return () => unsubProfile();
  }, [user]);

  useEffect(() => {
    if (!user || !isListed) return;

    const unsubChats = subscribeCounselorChats(
      user.uid,
      ({ pendingChats: nextPending, totalUnread: nextUnread }) => {
        setPendingChats(nextPending);
        setTotalUnread(nextUnread);
      },
      () => setError('Failed to load pending chat requests.')
    );

    const unsubClients = subscribeCounselorClientCount(user.uid, setClientCount, () =>
      setError('Failed to load client count.')
    );

    return () => {
      unsubChats();
      unsubClients();
    };
  }, [user, isListed]);

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100dvh',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!isListed) {
    return <CounselorProfileForm onProfileComplete={() => setIsListed(true)} />;
  }

  const navItems: DashboardNavItem<CounselorView>[] = [
    { text: 'Dashboard', icon: <DashboardOutlinedIcon fontSize="small" />, view: 'dashboard' },
    {
      text: 'Chats',
      icon: (
        <Badge badgeContent={totalUnread} color="error">
          <ChatBubbleOutlineOutlinedIcon fontSize="small" />
        </Badge>
      ),
      view: 'chats',
    },
  ];

  const renderActiveView = () => {
    if (activeView === 'chats') {
      return <CounselorChatList />;
    }
    if (!counselorData) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      );
    }
    return (
      <DashboardHome
        counselorData={counselorData}
        clientCount={clientCount}
        totalUnread={totalUnread}
        pendingChats={pendingChats}
        onError={setError}
        onSelectView={setActiveView}
      />
    );
  };

  return (
    <DashboardLayout
      title="Counsellor workspace"
      sectionLabel="COUNSELLOR WORKSPACE"
      userInitials={getInitials(counselorData?.name || user?.email, 'MC')}
      navItems={navItems}
      activeView={activeView}
      onSelectView={setActiveView}
      onLogout={() => void handleLogout()}
    >
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2.5 }}>
          {error}
        </Alert>
      )}
      {renderActiveView()}
    </DashboardLayout>
  );
};

export default CounselorDashboard;
