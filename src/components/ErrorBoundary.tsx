// src/components/ErrorBoundary.tsx
import React, { type ReactNode } from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';

interface ErrorBoundaryState {
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <Box
          sx={{
            minHeight: '100dvh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 3,
            bgcolor: 'var(--canvas)',
          }}
        >
          <Paper
            sx={{
              p: 4,
              maxWidth: 440,
              width: '100%',
              textAlign: 'center',
              borderRadius: '16px',
              border: '1px solid var(--line)',
            }}
          >
            <Typography variant="h6" gutterBottom>
              Something interrupted this view
            </Typography>
            <Typography color="error" variant="body2" sx={{ mb: 2.5 }}>
              Error: {this.state.error.message || 'Something went wrong'}
            </Typography>
            <Button variant="contained" onClick={() => window.location.reload()}>
              Reload Page
            </Button>
          </Paper>
        </Box>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
