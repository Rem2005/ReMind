// src/tests/authContextAndService.test.tsx
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import type { User } from 'firebase/auth';

const {
  mockOnAuthStateChanged,
  mockSignInWithEmailAndPassword,
  mockCreateUserWithEmailAndPassword,
  mockSignOut,
  mockDeleteUser,
  mockGetDoc,
  mockSetDoc,
  mockDoc,
} = vi.hoisted(() => ({
  mockOnAuthStateChanged: vi.fn(),
  mockSignInWithEmailAndPassword: vi.fn(),
  mockCreateUserWithEmailAndPassword: vi.fn(),
  mockSignOut: vi.fn().mockResolvedValue(undefined),
  mockDeleteUser: vi.fn().mockResolvedValue(undefined),
  mockGetDoc: vi.fn(),
  mockSetDoc: vi.fn(),
  mockDoc: vi.fn((_db: unknown, ...segments: string[]) => segments.join('/')),
}));

vi.mock('firebase/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/auth')>();
  return {
    ...actual,
    onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
    signInWithEmailAndPassword: (...args: unknown[]) => mockSignInWithEmailAndPassword(...args),
    createUserWithEmailAndPassword: (...args: unknown[]) =>
      mockCreateUserWithEmailAndPassword(...args),
    signOut: (...args: unknown[]) => mockSignOut(...args),
    deleteUser: (...args: unknown[]) => mockDeleteUser(...args),
  };
});

vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  return {
    ...actual,
    getDoc: (...args: unknown[]) => mockGetDoc(...args),
    setDoc: (...args: unknown[]) => mockSetDoc(...args),
    doc: (...args: Parameters<typeof actual.doc>) => mockDoc(...args),
  };
});

import { AuthProvider } from '../contexts/AuthContext';
import { useAuth } from '../hooks/useAuth';
import { loginWithEmail, logoutUser, signupUser } from '../services/authService';

const AuthStateProbe = () => {
  const { user, role, profile, loading } = useAuth();
  if (loading) return <div>loading</div>;
  return (
    <div>
      <span>uid:{user?.uid ?? 'none'}</span>
      <span>role:{role ?? 'none'}</span>
      <span>name:{profile?.name ?? 'none'}</span>
    </div>
  );
};

describe('AuthProvider state transitions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('transitions from loading -> unauthenticated -> counselor -> signed out and unsubscribes on unmount', async () => {
    let authListener: ((u: User | null) => void | Promise<void>) | undefined;
    const unsubscribe = vi.fn();

    mockOnAuthStateChanged.mockImplementation(
      (_auth: unknown, cb: (u: User | null) => void | Promise<void>) => {
        authListener = cb;
        return unsubscribe;
      }
    );

    const { unmount } = render(
      <AuthProvider>
        <AuthStateProbe />
      </AuthProvider>
    );

    expect(screen.getByText('loading')).toBeInTheDocument();

    await authListener?.(null);
    await waitFor(() => expect(screen.getByText('uid:none')).toBeInTheDocument());

    mockGetDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({ name: 'Dr. Patel', role: 'counselor' }),
    });

    await authListener?.({
      uid: 'c1',
      getIdTokenResult: vi.fn().mockResolvedValue({ claims: { role: 'counselor' } }),
    } as unknown as User);

    await waitFor(() => {
      expect(screen.getByText('uid:c1')).toBeInTheDocument();
      expect(screen.getByText('role:counselor')).toBeInTheDocument();
      expect(screen.getByText('name:Dr. Patel')).toBeInTheDocument();
    });

    await authListener?.(null);
    await waitFor(() => expect(screen.getByText('role:none')).toBeInTheDocument());

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('treats users without counselor custom claim as standard users even if profile fetch fails', async () => {
    let authListener: ((u: User | null) => void | Promise<void>) | undefined;
    mockOnAuthStateChanged.mockImplementation(
      (_auth: unknown, cb: (u: User | null) => void | Promise<void>) => {
        authListener = cb;
        return vi.fn();
      }
    );
    mockGetDoc.mockRejectedValueOnce(new Error('permission-denied'));

    render(
      <AuthProvider>
        <AuthStateProbe />
      </AuthProvider>
    );

    await authListener?.({
      uid: 'u1',
      getIdTokenResult: vi.fn().mockResolvedValue({ claims: {} }),
    } as unknown as User);

    await waitFor(() => {
      expect(screen.getByText('uid:u1')).toBeInTheDocument();
      expect(screen.getByText('role:user')).toBeInTheDocument();
      expect(screen.getByText('name:none')).toBeInTheDocument();
    });
  });
});

describe('authService login, signup rollback, and logout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('authorizes counselor via server custom claim and user via profile', async () => {
    mockSignInWithEmailAndPassword.mockResolvedValueOnce({
      user: {
        uid: 'c1',
        getIdTokenResult: vi.fn().mockResolvedValue({ claims: { role: 'counselor' } }),
      },
    });
    mockGetDoc.mockResolvedValueOnce({ exists: () => false });

    await expect(loginWithEmail('c@example.com', 'secret123')).resolves.toBe('counselor');

    mockSignInWithEmailAndPassword.mockResolvedValueOnce({
      user: {
        uid: 'u1',
        getIdTokenResult: vi.fn().mockResolvedValue({ claims: {} }),
      },
    });
    mockGetDoc.mockResolvedValueOnce({ exists: () => true, data: () => ({ role: 'user' }) });

    await expect(loginWithEmail('u@example.com', 'secret123')).resolves.toBe('user');
  });

  it('signs out and rejects when user attempts login without custom claim or valid user profile', async () => {
    mockSignInWithEmailAndPassword.mockResolvedValueOnce({
      user: {
        uid: 'spoof1',
        getIdTokenResult: vi.fn().mockResolvedValue({ claims: {} }),
      },
    });
    // Even if legacy Firestore document says 'counselor', loginWithEmail refuses counselor access without custom claim.
    mockGetDoc.mockResolvedValueOnce({ exists: () => true, data: () => ({ role: 'counselor' }) });

    await expect(loginWithEmail('spoof@example.com', 'secret123')).rejects.toThrow(
      'User role not found or not authorized'
    );
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it('validates signup inputs, assigns user role only, and rolls back Auth user if Firestore write fails', async () => {
    await expect(
      signupUser({ name: '   ', email: 'a@b.com', password: 'password' })
    ).rejects.toThrow('Full name is required.');

    await expect(signupUser({ name: 'Alice', email: 'a@b.com', password: '123' })).rejects.toThrow(
      'Password must be at least 6 characters long.'
    );

    const createdUser = { uid: 'u99', email: 'alice@example.com' };
    mockCreateUserWithEmailAndPassword.mockResolvedValueOnce({ user: createdUser });
    mockSetDoc.mockRejectedValueOnce(new Error('Firestore unavailable'));

    await expect(
      signupUser({ name: ' Alice ', email: 'alice@example.com', password: 'password123' })
    ).rejects.toThrow('Firestore unavailable');

    expect(mockSetDoc).toHaveBeenCalledWith(
      'users/u99',
      expect.objectContaining({ name: 'Alice', email: 'alice@example.com', role: 'user' })
    );
    expect(mockDeleteUser).toHaveBeenCalledWith(createdUser);

    await logoutUser();
    expect(mockSignOut).toHaveBeenCalled();
  });
});
