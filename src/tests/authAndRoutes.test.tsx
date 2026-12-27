// src/tests/authAndRoutes.test.tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { FirebaseError } from 'firebase/app';
import { mapAuthError } from '../services/authService';
import ProtectedRoute from '../components/ProtectedRoute';
import * as useAuthModule from '../hooks/useAuth';
import type { User } from 'firebase/auth';

describe('authService.mapAuthError', () => {
  it('maps modern Firebase credential and signup errors cleanly', () => {
    expect(mapAuthError(new FirebaseError('auth/invalid-credential', 'bad'))).toBe(
      'Invalid email or password. Please try again.'
    );
    expect(mapAuthError(new FirebaseError('auth/email-already-in-use', 'exists'))).toBe(
      'This email address is already in use.'
    );
    expect(mapAuthError(new FirebaseError('auth/weak-password', 'weak'))).toBe(
      'Password must be at least 6 characters long.'
    );
    expect(mapAuthError(new Error('Custom service error'))).toBe('Custom service error');
  });
});

describe('ProtectedRoute role enforcement', () => {
  const fakeUser = { uid: 'u1', email: 'u1@example.com' } as User;

  it('redirects unauthenticated visitors to /login', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: null,
      role: null,
      profile: null,
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/user-dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route
            path="/user-dashboard"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <div>User Area</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('redirects ordinary users away from counselor-only routes', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: fakeUser,
      role: 'user',
      profile: { role: 'user' },
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/counselor-dashboard']}>
        <Routes>
          <Route path="/user-dashboard" element={<div>User Area</div>} />
          <Route
            path="/counselor-dashboard"
            element={
              <ProtectedRoute allowedRoles={['counselor']}>
                <div>Counselor Area</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('User Area')).toBeInTheDocument();
  });

  it('allows verified counselors into counselor routes', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: fakeUser,
      role: 'counselor',
      profile: { role: 'counselor' },
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/counselor-dashboard']}>
        <Routes>
          <Route
            path="/counselor-dashboard"
            element={
              <ProtectedRoute allowedRoles={['counselor']}>
                <div>Counselor Area</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Counselor Area')).toBeInTheDocument();
  });
});
