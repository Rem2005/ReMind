// src/hooks/usePresence.ts
import { useEffect } from 'react';
import { startPresenceTracking } from '../services/presenceService';

export function usePresence(uid: string | undefined): void {
  useEffect(() => {
    if (!uid) return;
    return startPresenceTracking(uid);
  }, [uid]);
}
