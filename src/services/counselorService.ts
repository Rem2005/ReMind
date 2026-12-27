// src/services/counselorService.ts
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Counselor } from '../types/domain';

export async function listListedCounselors(): Promise<Counselor[]> {
  const q = query(collection(db, 'counselors'), where('isListed', '==', true));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<Counselor, 'id'>) }))
    .filter((counselor) => Boolean(counselor.name) && typeof counselor.name === 'string');
}

export async function saveCounselorProfile(params: {
  uid: string;
  fallbackName: string;
  specialization: string;
  bio: string;
}): Promise<void> {
  const userSnap = await getDoc(doc(db, 'users', params.uid));
  const userName =
    userSnap.exists() && typeof userSnap.data().name === 'string' && userSnap.data().name.trim()
      ? (userSnap.data().name as string)
      : params.fallbackName;

  await setDoc(doc(db, 'counselors', params.uid), {
    name: userName,
    specialization: params.specialization.trim(),
    bio: params.bio.trim(),
    isListed: true,
    createdAt: new Date(),
  });
}

export function subscribeCounselorProfile(
  uid: string,
  onData: (counselor: Counselor | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const counselorDocRef = doc(db, 'counselors', uid);
  return onSnapshot(
    counselorDocRef,
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      onData({ id: docSnap.id, ...(docSnap.data() as Omit<Counselor, 'id'>) });
    },
    onError
  );
}

export function subscribeCounselorClientCount(
  uid: string,
  onCount: (count: number) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const clientsCol = collection(db, 'counselors', uid, 'clients');
  return onSnapshot(clientsCol, (snapshot) => onCount(snapshot.size), onError);
}
