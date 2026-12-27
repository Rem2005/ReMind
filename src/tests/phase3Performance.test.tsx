// src/tests/phase3Performance.test.tsx
import { Suspense } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { User } from 'firebase/auth';
import { Timestamp, type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore';

const {
  mockGetDocs,
  mockOnSnapshot,
  mockOrderBy,
  mockLimit,
  mockStartAfter,
  mockSubscribeUserPresence,
  mockSubscribeCounselorChats,
} = vi.hoisted(() => ({
  mockGetDocs: vi.fn(),
  mockOnSnapshot: vi.fn(),
  mockOrderBy: vi.fn((field: string, dir?: string) => ({ __orderBy: field, dir })),
  mockLimit: vi.fn((n: number) => ({ __limit: n })),
  mockStartAfter: vi.fn((cursor: unknown) => ({ __startAfter: cursor })),
  mockSubscribeUserPresence: vi.fn(),
  mockSubscribeCounselorChats: vi.fn(),
}));

vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  return {
    ...actual,
    collection: vi.fn((_db: unknown, ...segments: string[]) => segments.join('/')),
    doc: vi.fn((_db: unknown, ...segments: string[]) => segments.join('/')),
    query: vi.fn((col: unknown, ...constraints: unknown[]) => ({ col, constraints })),
    orderBy: (field: string, dir?: 'asc' | 'desc') => mockOrderBy(field, dir),
    limit: (n: number) => mockLimit(n),
    startAfter: (cursor: unknown) => mockStartAfter(cursor),
    getDocs: (...args: unknown[]) => mockGetDocs(...args),
    onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
    updateDoc: vi.fn().mockResolvedValue(undefined),
    Timestamp: actual.Timestamp,
  };
});

vi.mock('../services/presenceService', () => ({
  subscribeUserPresence: (...args: unknown[]) => mockSubscribeUserPresence(...args),
}));

vi.mock('../components/VideoCallPanel', () => ({
  default: () => <div data-testid="video-panel">Video Panel</div>,
}));

import {
  CHAT_PAGE_SIZE,
  fetchOlderChatMessages,
  getMessageTimestampMs,
  mergeChatMessages,
  subscribeRecentChatMessages,
} from '../services/chatService';
import * as chatService from '../services/chatService';
import * as useAuthModule from '../hooks/useAuth';
import ChatRoom from '../components/ChatRoom';
import CounselorChatList from '../pages/CounselorChatList';
import ErrorBoundary from '../components/ErrorBoundary';
import { lazyWithRetry } from '../utils/lazyWithRetry';

function makeSnapshotDoc(id: string, text: string, ms: number) {
  return {
    id,
    data: () => ({
      text,
      senderId: 'u1',
      timestamp: Timestamp.fromMillis(ms),
    }),
  } as unknown as QueryDocumentSnapshot<DocumentData>;
}

describe('Chat cursor pagination helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merges older and concurrent live messages without duplicates in chronological order', () => {
    const older = [
      { id: 'm1', text: 'First', senderId: 'u1', timestamp: Timestamp.fromMillis(1000) },
      { id: 'm2', text: 'Second', senderId: 'c1', timestamp: Timestamp.fromMillis(2000) },
    ];
    const initialLive = [
      { id: 'm2', text: 'Second', senderId: 'c1', timestamp: Timestamp.fromMillis(2000) },
      { id: 'm3', text: 'Third', senderId: 'u1', timestamp: Timestamp.fromMillis(3000) },
    ];
    const merged1 = mergeChatMessages(older, initialLive);
    expect(merged1.map((m) => m.id)).toEqual(['m1', 'm2', 'm3']);

    // Simulate live window shifting forward (m2 drops out of live window, m4 arrives, m5 pending)
    const shiftedLive = [
      { id: 'm3', text: 'Third', senderId: 'u1', timestamp: Timestamp.fromMillis(3000) },
      { id: 'm4', text: 'Fourth', senderId: 'c1', timestamp: Timestamp.fromMillis(4000) },
      { id: 'm5', text: 'Pending', senderId: 'u1', timestamp: null },
    ];
    const merged2 = mergeChatMessages(merged1, shiftedLive);
    expect(merged2.map((m) => m.id)).toEqual(['m1', 'm2', 'm3', 'm4', 'm5']);
    expect(getMessageTimestampMs(merged2[4])).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('subscribes with descending limit and reverses into chronological order', () => {
    const doc3 = makeSnapshotDoc('m3', 'Newest', 3000);
    const doc2 = makeSnapshotDoc('m2', 'Older', 2000);
    const unsub = vi.fn();

    mockOnSnapshot.mockImplementationOnce(
      (_q: unknown, onNext: (snap: { docs: QueryDocumentSnapshot<DocumentData>[] }) => void) => {
        onNext({ docs: [doc3, doc2] });
        return unsub;
      }
    );

    const onPage = vi.fn();
    const stop = subscribeRecentChatMessages('c1_u1', 2, onPage, vi.fn());

    expect(mockOrderBy).toHaveBeenCalledWith('timestamp', 'desc');
    expect(mockLimit).toHaveBeenCalledWith(2);
    expect(onPage).toHaveBeenCalledWith({
      messages: [
        { id: 'm2', text: 'Older', senderId: 'u1', timestamp: Timestamp.fromMillis(2000) },
        { id: 'm3', text: 'Newest', senderId: 'u1', timestamp: Timestamp.fromMillis(3000) },
      ],
      oldestDoc: doc2,
      hasMore: true,
    });

    stop();
    expect(unsub).toHaveBeenCalledTimes(1);
  });

  it('fetches older cursor page with limit(pageSize + 1) to compute hasMore accurately', async () => {
    const cursorDoc = makeSnapshotDoc('m3', 'Cursor', 3000);
    const doc2 = makeSnapshotDoc('m2', 'Msg 2', 2000);
    const doc1 = makeSnapshotDoc('m1', 'Msg 1', 1000);
    const doc0 = makeSnapshotDoc('m0', 'Extra sentinel', 500);

    mockGetDocs.mockResolvedValueOnce({ docs: [doc2, doc1, doc0] });

    const page = await fetchOlderChatMessages('c1_u1', cursorDoc, 2);

    expect(mockStartAfter).toHaveBeenCalledWith(cursorDoc);
    expect(mockLimit).toHaveBeenCalledWith(3);
    expect(page.hasMore).toBe(true);
    expect(page.oldestDoc).toBe(doc1);
    expect(page.messages.map((m) => m.id)).toEqual(['m1', 'm2']);
  });
});

describe('ChatRoom pagination UI & failure recovery', () => {
  const fakeUser = { uid: 'u1' } as User;

  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: fakeUser,
      role: 'user',
      profile: { role: 'user' },
      loading: false,
    });
  });

  it('loads older messages on demand without duplicates and handles pagination errors gracefully', async () => {
    const cursorDoc = makeSnapshotDoc('m2', 'Recent message', 2000);
    const olderDoc = makeSnapshotDoc('m1', 'Older message', 1000);

    vi.spyOn(chatService, 'subscribeChatThread').mockImplementation(() => vi.fn());
    vi.spyOn(chatService, 'markChatRead').mockResolvedValue(undefined);
    vi.spyOn(chatService, 'subscribeRecentChatMessages').mockImplementation(
      (_chatId, _pageSize, onPage) => {
        onPage({
          messages: [
            {
              id: 'm2',
              text: 'Recent message',
              senderId: 'u1',
              timestamp: Timestamp.fromMillis(2000),
            },
          ],
          oldestDoc: cursorDoc,
          hasMore: true,
        });
        return vi.fn();
      }
    );

    const fetchOlderSpy = vi
      .spyOn(chatService, 'fetchOlderChatMessages')
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockResolvedValueOnce({
        messages: [
          {
            id: 'm1',
            text: 'Older message',
            senderId: 'c1',
            timestamp: Timestamp.fromMillis(1000),
          },
        ],
        oldestDoc: olderDoc,
        hasMore: false,
      });

    render(<ChatRoom chatId="c1_u1" role="user" initialPeerName="Dr. Patel" />);

    expect(screen.getByText('Recent message')).toBeInTheDocument();
    const loadOlderBtn = screen.getByRole('button', { name: 'Load older messages' });
    fireEvent.click(loadOlderBtn);

    await waitFor(() =>
      expect(
        screen.getByText('Failed to load older messages. Please try again.')
      ).toBeInTheDocument()
    );
    expect(screen.getByText('Recent message')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Load older messages' }));

    await waitFor(() => expect(screen.getByText('Older message')).toBeInTheDocument());
    expect(fetchOlderSpy).toHaveBeenCalledWith('c1_u1', cursorDoc, CHAT_PAGE_SIZE);
    expect(screen.queryByRole('button', { name: 'Load older messages' })).not.toBeInTheDocument();
  });
});

describe('CounselorChatList RTDB listener stability', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: { uid: 'c1' } as User,
      role: 'counselor',
      profile: { role: 'counselor' },
      loading: false,
    });
  });

  it('does not tear down and re-subscribe presence listeners when chat message metadata updates', async () => {
    let emitChats: ((data: chatService.CounselorChatsSnapshot) => void) | undefined;
    const unsubPresence = vi.fn();
    mockSubscribeUserPresence.mockReturnValue(unsubPresence);
    mockSubscribeCounselorChats.mockImplementation(
      (_uid: string, onData: (data: chatService.CounselorChatsSnapshot) => void) => {
        emitChats = onData;
        return vi.fn();
      }
    );
    vi.spyOn(chatService, 'subscribeCounselorChats').mockImplementation(
      mockSubscribeCounselorChats
    );

    const { unmount } = render(
      <MemoryRouter>
        <CounselorChatList />
      </MemoryRouter>
    );

    emitChats?.({
      chats: [
        { id: 'c1_u1', clientId: 'u1', clientName: 'Alice', lastMessage: 'Msg 1', unreadCount: 1 },
      ],
      pendingChats: [],
      totalUnread: 1,
    });

    await waitFor(() => {
      expect(screen.getByText('Chat with Alice')).toBeInTheDocument();
      expect(mockSubscribeUserPresence).toHaveBeenCalledTimes(1);
    });
    expect(unsubPresence).not.toHaveBeenCalled();

    // Update message text & unread count for the same clientId u1
    emitChats?.({
      chats: [
        { id: 'c1_u1', clientId: 'u1', clientName: 'Alice', lastMessage: 'Msg 2', unreadCount: 2 },
      ],
      pendingChats: [],
      totalUnread: 2,
    });

    await waitFor(() => expect(screen.getByText('Msg 2')).toBeInTheDocument());
    expect(mockSubscribeUserPresence).toHaveBeenCalledTimes(1);
    expect(unsubPresence).not.toHaveBeenCalled();

    unmount();
    expect(unsubPresence).toHaveBeenCalledTimes(1);
  });
});

describe('lazyWithRetry and ErrorBoundary route loading resilience', () => {
  it('retries a failed chunk import once and recovers cleanly', async () => {
    const importer = vi
      .fn()
      .mockRejectedValueOnce(new Error('ChunkLoadError'))
      .mockResolvedValueOnce({ default: () => <div>Recovered Route</div> });

    const LazyComp = lazyWithRetry(importer);

    render(
      <ErrorBoundary>
        <Suspense fallback={<div>Loading...</div>}>
          <LazyComp />
        </Suspense>
      </ErrorBoundary>
    );

    await waitFor(() => expect(screen.getByText('Recovered Route')).toBeInTheDocument());
    expect(importer).toHaveBeenCalledTimes(2);
  });

  it('surfaces ErrorBoundary recovery UI when lazy import fails twice', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const importer = vi.fn().mockRejectedValue(new Error('Network chunk unavailable'));
    const LazyComp = lazyWithRetry(importer);

    render(
      <ErrorBoundary>
        <Suspense fallback={<div>Loading...</div>}>
          <LazyComp />
        </Suspense>
      </ErrorBoundary>
    );

    await waitFor(() =>
      expect(screen.getByText('Error: Network chunk unavailable')).toBeInTheDocument()
    );
    expect(screen.getByRole('button', { name: 'Reload Page' })).toBeInTheDocument();
    expect(importer).toHaveBeenCalledTimes(2);
    consoleSpy.mockRestore();
  });
});
