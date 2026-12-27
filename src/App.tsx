// src/App.tsx
import React, { Suspense } from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import { AuthProvider } from './contexts/AuthContext';
import { AppThemeProvider } from './contexts/ThemeContext';
import { useAuth } from './hooks/useAuth';
import { usePresence } from './hooks/usePresence';
import ErrorBoundary from './components/ErrorBoundary';
import ProtectedRoute from './components/ProtectedRoute';
import RouteFallback from './components/RouteFallback';
import HomePage from './pages/HomePage';
import { lazyWithRetry } from './utils/lazyWithRetry';

const Login = lazyWithRetry(() => import('./pages/Login'));
const Signup = lazyWithRetry(() => import('./pages/Signup'));
const UserDashboard = lazyWithRetry(() => import('./pages/UserDashboard'));
const CounselorDashboard = lazyWithRetry(() => import('./pages/CounselorDashboard'));
const UserChatInterface = lazyWithRetry(() => import('./pages/UserChatInterface'));
const CounselorChatInterface = lazyWithRetry(() => import('./pages/CounselorChatInterface'));

const NotFoundPage: React.FC = () => (
  <Box
    sx={{
      minHeight: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      p: 3,
      textAlign: 'center',
      gap: 2,
    }}
  >
    <Typography variant="h4">Page not found</Typography>
    <Typography color="text.secondary">
      The page you are looking for is unavailable or moved.
    </Typography>
    <Button variant="contained" href="/">
      Back to home
    </Button>
  </Box>
);

const AppRoutes: React.FC = () => {
  const { user } = useAuth();
  usePresence(user?.uid);

  return (
    <Router>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/user-dashboard"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <UserDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/counselor-dashboard"
            element={
              <ProtectedRoute allowedRoles={['counselor']}>
                <CounselorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat/:chatId"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <UserChatInterface />
              </ProtectedRoute>
            }
          />
          <Route
            path="/counselor-chat/:chatId"
            element={
              <ProtectedRoute allowedRoles={['counselor']}>
                <CounselorChatInterface />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </Router>
  );
};

const App: React.FC = () => (
  <AppThemeProvider>
    <ErrorBoundary>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ErrorBoundary>
  </AppThemeProvider>
);

export default App;
