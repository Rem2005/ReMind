// src/services/authService.ts
import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { AppRole, UserProfile } from '../types/domain';

export function mapAuthError(
  err: unknown,
  fallback = 'An unexpected error occurred. Please try again later.'
): string {
  if (!(err instanceof FirebaseError)) {
    return err instanceof Error && err.message ? err.message : fallback;
  }

  switch (err.code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'This email address is already in use.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return fallback;
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const docSnap = await getDoc(doc(db, 'users', uid));
  if (!docSnap.exists()) {
    return null;
  }
  return docSnap.data() as UserProfile;
}

export async function loginWithEmail(email: string, password: string): Promise<AppRole> {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  const [tokenResult, profile] = await Promise.all([
    user.getIdTokenResult(true),
    fetchUserProfile(user.uid),
  ]);

  if (tokenResult.claims.role === 'counselor') {
    return 'counselor';
  }

  if (profile?.role === 'user') {
    return 'user';
  }

  await signOut(auth);
  throw new Error('User role not found or not authorized. Please contact support.');
}

export async function signupUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  const trimmedName = params.name.trim();
  if (!trimmedName) {
    throw new Error('Full name is required.');
  }
  if (params.password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const userCredential = await createUserWithEmailAndPassword(auth, params.email, params.password);
  const user = userCredential.user;

  try {
    // Public signup always assigns standard 'user' role; counselor privileges are server-provisioned.
    await setDoc(doc(db, 'users', user.uid), {
      name: trimmedName,
      email: user.email ?? params.email,
      role: 'user',
      createdAt: new Date(),
    });
  } catch (err) {
    // Avoid leaving an orphaned Auth account without a Firestore profile if profile creation fails.
    await deleteUser(user).catch(() => undefined);
    throw err;
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}
