// src/pages/CounselorDashboard.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Box,
  Card,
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
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ChatIcon from '@mui/icons-material/Chat';
import DashboardIcon from '@mui/icons-material/Dashboard';
import MarkChatReadIcon from '@mui/icons-material/MarkChatRead';
import PeopleIcon from '@mui/icons-material/People';
import DashboardLayout, { type DashboardNavItem } from '../components/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { logoutUser } from '../services/authService';
import { activateChat, subscribeCounselorChats } from '../services/chatService';
import {
  subscribeCounselorClientCount,
  subscribeCounselorProfile,
} from '../services/counselorService';
import type { Counselor, PendingChatSummary } from '../types/domain';
import CounselorChatList from './CounselorChatList';
import CounselorProfileForm from './CounselorProfileForm';

type CounselorView = 'dashboard' | 'chats';

interface DashboardHomeProps {
  counselorData: Counselor;
  clientCount: number;
  pendingChats: PendingChatSummary[];
  onError: (message: string) => void;
}

const DashboardHome: React.FC<DashboardHomeProps> = ({
  counselorData,
  clientCount,
  pendingChats,
  onError,
}) => {
  const navigate = useNavigate();

  const handleOpenChat = async (chatId: string, clientName: string) => {
    try {
      await activateChat(chatId);
      navigate(`/counselor-chat/${chatId}`, { state: { clientName } });
    } catch {
      onError('Unable to open chat. Please try again.');
    }
  };

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card sx={{ height: '100%' }}>
          <CardContent>
            <PeopleIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
            <Typography variant="h5">{clientCount}</Typography>
            <Typography color="text.secondary">Active Clients</Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card sx={{ height: '100%' }}>
          <CardContent>
            <AccountCircleIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
            <Typography variant="h5">{counselorData.name}</Typography>
            <Typography color="text.secondary">{counselorData.specialization}</Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={12}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Pending Chat Requests
            </Typography>
            {pendingChats.length === 0 ? (
              <Typography color="text.secondary">No new requests at the moment.</Typography>
            ) : (
              <List>
                {pendingChats.map((chat) => (
                  <ListItem key={chat.id} disablePadding divider>
                    <ListItemButton onClick={() => void handleOpenChat(chat.id, chat.clientName)}>
                      <ListItemIcon>
                        <Badge
                          badgeContent={chat.unreadCount > 0 ? chat.unreadCount : null}
                          color="error"
                        >
                          <MarkChatReadIcon />
                        </Badge>
                      </ListItemIcon>
                      <ListItemText
                        primary={`New request from ${chat.clientName}`}
                        secondary={
                          chat.lastMessage ? `"${chat.lastMessage.text}"` : 'Click to respond'
                        }
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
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
        sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!isListed) {
    return <CounselorProfileForm onProfileComplete={() => setIsListed(true)} />;
  }

  const navItems: DashboardNavItem<CounselorView>[] = [
    { text: 'Dashboard', icon: <DashboardIcon />, view: 'dashboard' },
    {
      text: 'Chats',
      icon: (
        <Badge badgeContent={totalUnread} color="error">
          <ChatIcon />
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
        pendingChats={pendingChats}
        onError={setError}
      />
    );
  };

  return (
    <DashboardLayout
      title="Counselor Dashboard"
      navItems={navItems}
      activeView={activeView}
      onSelectView={setActiveView}
      onLogout={() => void handleLogout()}
    >
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {renderActiveView()}
    </DashboardLayout>
  );
};

export default CounselorDashboard;
