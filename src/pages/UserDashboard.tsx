// src/pages/UserDashboard.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, CardContent, CircularProgress, Grid, Typography } from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ChatIcon from '@mui/icons-material/Chat';
import DashboardIcon from '@mui/icons-material/Dashboard';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import DashboardLayout, { type DashboardNavItem } from '../components/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { logoutUser } from '../services/authService';
import type { UserProfile } from '../types/domain';
import CounselorListComponent from './CounselorListComponent';
import ResourcesPage from './ResourcesPage';

type UserView = 'dashboard' | 'chat' | 'report' | 'resources';

const DashboardHome: React.FC<{ profile: UserProfile | null; fallbackEmail?: string | null }> = ({
  profile,
  fallbackEmail,
}) => (
  <>
    <Typography variant="h4" gutterBottom>
      Welcome, {profile?.name || profile?.email || fallbackEmail || 'User'}!
    </Typography>
    <Grid container spacing={3}>
      <Grid size={12}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Self-Condition Report
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Daily mood tracking is not yet available in this release. Use Chat or Resources in the
              sidebar to connect with a counselor or read recovery guides.
            </Typography>
            <Button variant="contained" disabled sx={{ mt: 2 }}>
              Mood Tracking Coming Soon
            </Button>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  </>
);

const ReportComponent: React.FC = () => (
  <Card>
    <CardContent>
      <Typography variant="h5" gutterBottom>
        Your Progress
      </Typography>
      <Typography color="text.secondary">
        Mood tracking and personal progress charts are not yet available in this release.
      </Typography>
    </CardContent>
  </Card>
);

const UserDashboard: React.FC = () => {
  const { user, profile, loading } = useAuth();
  const [activeView, setActiveView] = useState<UserView>('dashboard');
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  const navItems: DashboardNavItem<UserView>[] = [
    { text: 'Dashboard', icon: <DashboardIcon />, view: 'dashboard' },
    { text: 'Chat', icon: <ChatIcon />, view: 'chat' },
    { text: 'My Reports', icon: <AssessmentIcon />, view: 'report' },
    { text: 'Resources', icon: <LibraryBooksIcon />, view: 'resources' },
  ];

  const renderActiveView = () => {
    if (loading) {
      return <CircularProgress />;
    }
    switch (activeView) {
      case 'dashboard':
        return <DashboardHome profile={profile} fallbackEmail={user?.email} />;
      case 'chat':
        return <CounselorListComponent />;
      case 'resources':
        return <ResourcesPage />;
      case 'report':
        return <ReportComponent />;
      default:
        return <DashboardHome profile={profile} fallbackEmail={user?.email} />;
    }
  };

  return (
    <DashboardLayout
      title="User Dashboard"
      navItems={navItems}
      activeView={activeView}
      onSelectView={setActiveView}
      onLogout={() => void handleLogout()}
    >
      {renderActiveView()}
    </DashboardLayout>
  );
};

export default UserDashboard;
