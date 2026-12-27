// src/services/chatService.ts
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  AppRole,
  ChatListItem,
  ChatMessage,
  ChatThread,
  PendingChatSummary,
  UserChatListItem,
} from '../types/domain';

export const CHAT_PAGE_SIZE = 25;

export interface ChatMessagesPage {
  messages: ChatMessage[];
  oldestDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export function buildChatId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export function getMessageTimestampMs(msg: ChatMessage): number {
  const ts = msg.timestamp as { toMillis?: () => number; seconds?: number } | Date | null;
  if (ts && typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (ts instanceof Date) {
    return ts.getTime();
  }
  if (ts && typeof (ts as { seconds?: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  // Pending local serverTimestamp() writes sort after confirmed messages until server assigns a time.
  return Number.MAX_SAFE_INTEGER;
}

export function mergeChatMessages(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const msg of existing) {
    byId.set(msg.id, msg);
  }
  for (const msg of incoming) {
    byId.set(msg.id, msg);
  }
  return Array.from(byId.values()).sort((a, b) => {
    const diff = getMessageTimestampMs(a) - getMessageTimestampMs(b);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
}

function cleanParticipantNames(
  data: Record<string, string | undefined>
): Record<string, string | null> {
  const cleaned: Record<string, string | null> = {};
  for (const [key, value] of Object.entries(data)) {
    cleaned[key] = value === undefined ? null : value;
  }
  return cleaned;
}

export async function ensureCounselorChat(params: {
  userId: string;
  counselorId: string;
  counselorName: string;
}): Promise<string> {
  const { userId, counselorId, counselorName } = params;
  const userDocSnap = await getDoc(doc(db, 'users', userId));
  const userName = userDocSnap.exists() ? userDocSnap.data().name || 'A User' : 'A User';

  const chatId = buildChatId(userId, counselorId);
  const chatDocRef = doc(db, 'chats', chatId);
  const chatSnap = await getDoc(chatDocRef);

  if (!chatSnap.exists()) {
    await setDoc(chatDocRef, {
      participants: [userId, counselorId],
      participantNames: cleanParticipantNames({
        [userId]: userName,
        [counselorId]: counselorName || 'Unknown Counselor',
      }),
      createdAt: new Date(),
      status: 'pending',
      lastMessage: null,
    });

    await setDoc(doc(db, 'counselors', counselorId, 'clients', userId), {
      clientId: userId,
      startedAt: new Date(),
    });
  }

  return chatId;
}

export function subscribeChatThread(
  chatId: string,
  onData: (chat: ChatThread | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'chats', chatId),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      onData({ id: docSnap.id, ...(docSnap.data() as Omit<ChatThread, 'id'>) });
    },
    onError
  );
}

function mapDescDocsToChronological(docs: QueryDocumentSnapshot<DocumentData>[]): ChatMessage[] {
  return [...docs].reverse().map((docSnap) => ({
    id: docSnap.id,
    ...(docSnap.data() as Omit<ChatMessage, 'id'>),
  }));
}

export function subscribeRecentChatMessages(
  chatId: string,
  pageSize: number,
  onPage: (page: ChatMessagesPage) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('timestamp', 'desc'),
    limit(pageSize)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs;
      onPage({
        messages: mapDescDocsToChronological(docs),
        oldestDoc: docs.length > 0 ? docs[docs.length - 1] : null,
        hasMore: docs.length >= pageSize,
      });
    },
    onError
  );
}

export async function fetchOlderChatMessages(
  chatId: string,
  cursorDoc: QueryDocumentSnapshot<DocumentData>,
  pageSize = CHAT_PAGE_SIZE
): Promise<ChatMessagesPage> {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('timestamp', 'desc'),
    startAfter(cursorDoc),
    limit(pageSize + 1)
  );
  const snapshot = await getDocs(q);
  const hasMore = snapshot.docs.length > pageSize;
  const pageDocs = hasMore ? snapshot.docs.slice(0, pageSize) : snapshot.docs;
  return {
    messages: mapDescDocsToChronological(pageDocs),
    oldestDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
    hasMore,
  };
}

export async function sendChatMessage(params: {
  chatId: string;
  senderId: string;
  senderRole: AppRole;
  text: string;
}): Promise<void> {
  const trimmed = params.text.trim();
  if (!trimmed) return;

  await addDoc(collection(db, 'chats', params.chatId, 'messages'), {
    text: trimmed,
    senderId: params.senderId,
    timestamp: serverTimestamp(),
  });

  const unreadField =
    params.senderRole === 'counselor' ? 'userUnreadCount' : 'counselorUnreadCount';

  await updateDoc(doc(db, 'chats', params.chatId), {
    lastMessage: { text: trimmed, timestamp: serverTimestamp() },
    [unreadField]: increment(1),
  });
}

export async function markChatRead(chatId: string, role: AppRole): Promise<void> {
  const chatDocRef = doc(db, 'chats', chatId);
  if (role === 'counselor') {
    await updateDoc(chatDocRef, {
      status: 'active',
      counselorUnreadCount: 0,
    });
  } else {
    await updateDoc(chatDocRef, {
      userUnreadCount: 0,
    });
  }
}

export async function activateChat(chatId: string): Promise<void> {
  await updateDoc(doc(db, 'chats', chatId), { status: 'active' });
}

export interface CounselorChatsSnapshot {
  chats: ChatListItem[];
  pendingChats: PendingChatSummary[];
  totalUnread: number;
}

export function subscribeCounselorChats(
  counselorUid: string,
  onData: (snapshot: CounselorChatsSnapshot) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'chats'), where('participants', 'array-contains', counselorUid));
  return onSnapshot(
    q,
    (querySnapshot) => {
      const allChats: ChatThread[] = querySnapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChatThread, 'id'>),
      }));

      const chats: ChatListItem[] = [];
      const pendingChats: PendingChatSummary[] = [];
      let totalUnread = 0;

      for (const chat of allChats) {
        const participants = Array.isArray(chat.participants) ? chat.participants : [];
        const clientUid = participants.find((p) => p !== counselorUid);
        if (!clientUid) continue;

        const clientName = chat.participantNames?.[clientUid] || 'A User';
        const unreadCount = chat.counselorUnreadCount || 0;
        totalUnread += unreadCount;

        chats.push({
          id: chat.id,
          clientId: clientUid,
          clientName,
          lastMessage: chat.lastMessage?.text || 'No messages yet',
          unreadCount,
        });

        if (chat.status === 'pending') {
          pendingChats.push({
            id: chat.id,
            clientName,
            unreadCount,
            lastMessage: chat.lastMessage,
          });
        }
      }

      onData({ chats, pendingChats, totalUnread });
    },
    onError
  );
}

export function subscribeUserChats(
  userUid: string,
  onData: (chats: UserChatListItem[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'chats'), where('participants', 'array-contains', userUid));
  return onSnapshot(
    q,
    (querySnapshot) => {
      const items: UserChatListItem[] = [];
      for (const d of querySnapshot.docs) {
        const chat = d.data() as Omit<ChatThread, 'id'>;
        const participants = Array.isArray(chat.participants) ? chat.participants : [];
        const counselorUid = participants.find((p) => p !== userUid);
        if (!counselorUid) continue;

        items.push({
          id: d.id,
          counselorId: counselorUid,
          counselorName: chat.participantNames?.[counselorUid] || 'Counsellor',
          lastMessage: chat.lastMessage?.text || 'No messages yet',
          unreadCount: chat.userUnreadCount || 0,
          status: chat.status || 'pending',
        });
      }
      onData(items);
    },
    onError
  );
}
