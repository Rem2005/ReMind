// src/types/domain.ts
import type { FieldValue, Timestamp } from 'firebase/firestore';

export type AppRole = 'user' | 'counselor';

export type ChatStatus = 'pending' | 'active' | 'closed';

export interface UserProfile {
  name?: string;
  email?: string;
  role: AppRole;
  createdAt?: Timestamp | Date;
}

export interface Counselor {
  id: string;
  name: string;
  specialization?: string;
  bio?: string;
  isListed: boolean;
}

export interface ChatLastMessage {
  text: string;
  timestamp?: Timestamp | FieldValue | null;
}

export interface ChatThread {
  id: string;
  participants: string[];
  participantNames?: Record<string, string>;
  status: ChatStatus;
  counselorUnreadCount?: number;
  userUnreadCount?: number;
  lastMessage?: ChatLastMessage | null;
}

export interface ChatListItem {
  id: string;
  clientId: string;
  clientName: string;
  lastMessage: string;
  unreadCount: number;
}

export interface UserChatListItem {
  id: string;
  counselorId: string;
  counselorName: string;
  lastMessage: string;
  unreadCount: number;
  status: ChatStatus;
}

export interface PendingChatSummary {
  id: string;
  clientName: string;
  unreadCount: number;
  lastMessage?: ChatLastMessage | null;
}

export interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  timestamp: Timestamp | FieldValue | null;
}

export interface AgoraTokenResponse {
  token: string;
  appId: string;
  uid: string;
  expiresIn: number;
}
