// src/contexts/AuthContext.tsx
import React, { useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { fetchUserProfile } from '../services/authService';
import type { AppRole, UserProfile } from '../types/domain';
import { AuthContext } from './authContextInstance';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;

      if (!nextUser) {
        setUser(null);
        setRole(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setUser(nextUser);

      try {
        const [tokenResult, userProfile] = await Promise.all([
          nextUser.getIdTokenResult(),
          fetchUserProfile(nextUser.uid).catch(() => null),
        ]);
        if (!active) return;

        const resolvedRole: AppRole =
          tokenResult.claims.role === 'counselor' ? 'counselor' : 'user';
        setRole(resolvedRole);
        setProfile(userProfile);
      } catch {
        if (!active) return;
        setRole(null);
        setProfile(null);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({ user, role, profile, loading }), [user, role, profile, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
