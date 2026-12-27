// src/contexts/authContextInstance.ts
import { createContext } from 'react';
import type { User } from 'firebase/auth';
import type { AppRole, UserProfile } from '../types/domain';

export interface AuthContextValue {
  user: User | null;
  role: AppRole | null;
  profile: UserProfile | null;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
