// src/services/presenceService.ts
import { onDisconnect, onValue, ref, set } from 'firebase/database';
import { rtdb } from '../lib/firebase';

export function startPresenceTracking(uid: string): () => void {
  const userStatusDatabaseRef = ref(rtdb, `/status/${uid}`);
  const connectedRef = ref(rtdb, '.info/connected');

  return onValue(connectedRef, (snapshot) => {
    if (snapshot.val() === false) {
      return;
    }

    const offlinePayload = {
      state: 'offline',
      last_changed: Date.now(),
    };
    const onlinePayload = {
      state: 'online',
      last_changed: Date.now(),
    };

    onDisconnect(userStatusDatabaseRef)
      .set(offlinePayload)
      .then(() => set(userStatusDatabaseRef, onlinePayload))
      .catch(() => {
        // Ignore transient disconnect/permission errors during auth teardown.
      });
  });
}

export function subscribeUserPresence(
  uid: string,
  onChange: (isOnline: boolean) => void
): () => void {
  const clientStatusRef = ref(rtdb, `/status/${uid}`);
  return onValue(
    clientStatusRef,
    (snapshot) => {
      onChange(snapshot.val()?.state === 'online');
    },
    () => {
      onChange(false);
    }
  );
}
