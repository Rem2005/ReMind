// src/tests/servicesAndPresence.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

const {
  mockDoc,
  mockCollection,
  mockQuery,
  mockWhere,
  mockGetDoc,
  mockGetDocs,
  mockSetDoc,
  mockOnSnapshot,
  mockRef,
  mockOnValue,
  mockSetRtdb,
  mockOnDisconnect,
  mockOnDisconnectSet,
} = vi.hoisted(() => {
  const onDisconnectSet = vi.fn().mockResolvedValue(undefined);
  return {
    mockDoc: vi.fn((db: unknown, ...segments: string[]) => {
      void db;
      return segments.join('/');
    }),
    mockCollection: vi.fn((db: unknown, ...segments: string[]) => {
      void db;
      return segments.join('/');
    }),
    mockQuery: vi.fn((col: unknown, ...rest: unknown[]) => ({ col, rest })),
    mockWhere: vi.fn((field: unknown, op: string, val: unknown) => ({ field, op, val })),
    mockGetDoc: vi.fn(),
    mockGetDocs: vi.fn(),
    mockSetDoc: vi.fn().mockResolvedValue(undefined),
    mockOnSnapshot: vi.fn(),
    mockRef: vi.fn((db: unknown, path: string) => {
      void db;
      return path;
    }),
    mockOnValue: vi.fn(),
    mockSetRtdb: vi.fn().mockResolvedValue(undefined),
    mockOnDisconnect: vi.fn((refObj: unknown) => {
      void refObj;
      return { set: onDisconnectSet };
    }),
    mockOnDisconnectSet: onDisconnectSet,
  };
});

vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  return {
    ...actual,
    doc: (...args: Parameters<typeof actual.doc>) => mockDoc(...args),
    collection: (...args: Parameters<typeof actual.collection>) => mockCollection(...args),
    query: (...args: Parameters<typeof actual.query>) => mockQuery(...args),
    where: (...args: Parameters<typeof actual.where>) => mockWhere(...args),
    getDoc: (...args: Parameters<typeof actual.getDoc>) => mockGetDoc(...args),
    getDocs: (...args: Parameters<typeof actual.getDocs>) => mockGetDocs(...args),
    setDoc: (...args: Parameters<typeof actual.setDoc>) => mockSetDoc(...args),
    onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
  };
});

vi.mock('firebase/database', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/database')>();
  return {
    ...actual,
    ref: (db: unknown, path: string) => mockRef(db, path),
    onValue: (refObj: unknown, cb: unknown, errCb?: unknown) => mockOnValue(refObj, cb, errCb),
    set: (refObj: unknown, val: unknown) => mockSetRtdb(refObj, val),
    onDisconnect: (refObj: unknown) => mockOnDisconnect(refObj),
  };
});

import {
  listListedCounselors,
  saveCounselorProfile,
  subscribeCounselorClientCount,
  subscribeCounselorProfile,
} from '../services/counselorService';
import { ensureCounselorChat, subscribeCounselorChats } from '../services/chatService';
import { startPresenceTracking, subscribeUserPresence } from '../services/presenceService';
import { usePresence } from '../hooks/usePresence';

describe('counselorService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists only valid listed counselors and omits email when saving profile', async () => {
    mockGetDocs.mockResolvedValueOnce({
      docs: [
        { id: 'c1', data: () => ({ name: 'Dr. A', specialization: 'Trauma', isListed: true }) },
        { id: 'c2', data: () => ({ name: '', isListed: true }) },
      ],
    });

    const list = await listListedCounselors();
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('c1');

    mockGetDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({ name: 'Dr. A' }),
    });

    await saveCounselorProfile({
      uid: 'c1',
      fallbackName: 'fallback@example.com',
      specialization: ' Anxiety ',
      bio: ' Bio ',
    });

    const savedPayload = mockSetDoc.mock.calls[0][1] as Record<string, unknown>;
    expect(savedPayload.name).toBe('Dr. A');
    expect(savedPayload.specialization).toBe('Anxiety');
    expect(savedPayload.bio).toBe('Bio');
    expect(savedPayload.isListed).toBe(true);
    expect('email' in savedPayload).toBe(false);
  });

  it('forwards counselor profile/client counts and errors cleanly', () => {
    const unsubProfile = vi.fn();
    mockOnSnapshot.mockImplementationOnce(
      (_ref: unknown, onData: (snap: unknown) => void, onErr: (e: Error) => void) => {
        onData({ exists: () => false });
        onErr(new Error('profile err'));
        return unsubProfile;
      }
    );

    const onProfile = vi.fn();
    const onProfileErr = vi.fn();
    const stopProfile = subscribeCounselorProfile('c1', onProfile, onProfileErr);
    expect(onProfile).toHaveBeenCalledWith(null);
    expect(onProfileErr).toHaveBeenCalledWith(expect.objectContaining({ message: 'profile err' }));
    stopProfile();
    expect(unsubProfile).toHaveBeenCalledTimes(1);

    mockOnSnapshot.mockImplementationOnce((_ref: unknown, onData: (snap: unknown) => void) => {
      onData({ size: 4 });
      return vi.fn();
    });
    const onCount = vi.fn();
    subscribeCounselorClientCount('c1', onCount, vi.fn());
    expect(onCount).toHaveBeenCalledWith(4);
  });
});

describe('chatService membership & aggregation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates pending chat + client entry once, and skips creation if chat exists', async () => {
    mockGetDoc
      .mockResolvedValueOnce({ exists: () => true, data: () => ({ name: 'Alice' }) })
      .mockResolvedValueOnce({ exists: () => false });

    const chatId = await ensureCounselorChat({
      userId: 'u1',
      counselorId: 'c1',
      counselorName: 'Dr. A',
    });

    expect(chatId).toBe('c1_u1');
    expect(mockSetDoc).toHaveBeenCalledTimes(2);
    expect(mockSetDoc).toHaveBeenNthCalledWith(
      1,
      'chats/c1_u1',
      expect.objectContaining({
        participants: ['u1', 'c1'],
        status: 'pending',
      })
    );
    expect(mockSetDoc).toHaveBeenNthCalledWith(
      2,
      'counselors/c1/clients/u1',
      expect.objectContaining({ clientId: 'u1' })
    );

    vi.clearAllMocks();
    mockGetDoc
      .mockResolvedValueOnce({ exists: () => true, data: () => ({ name: 'Alice' }) })
      .mockResolvedValueOnce({ exists: () => true });

    await ensureCounselorChat({ userId: 'u1', counselorId: 'c1', counselorName: 'Dr. A' });
    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it('aggregates chat list, pending requests, and unread total', () => {
    mockOnSnapshot.mockImplementationOnce((_q: unknown, onData: (snap: unknown) => void) => {
      onData({
        docs: [
          {
            id: 'c1_u1',
            data: () => ({
              participants: ['u1', 'c1'],
              participantNames: { u1: 'Alice' },
              status: 'pending',
              counselorUnreadCount: 2,
              lastMessage: { text: 'Need help' },
            }),
          },
          {
            id: 'c1_u2',
            data: () => ({
              participants: ['u2', 'c1'],
              participantNames: { u2: 'Bob' },
              status: 'active',
              counselorUnreadCount: 1,
            }),
          },
        ],
      });
      return vi.fn();
    });

    const onData = vi.fn();
    subscribeCounselorChats('c1', onData, vi.fn());

    expect(onData).toHaveBeenCalledWith({
      chats: [
        {
          id: 'c1_u1',
          clientId: 'u1',
          clientName: 'Alice',
          lastMessage: 'Need help',
          unreadCount: 2,
        },
        {
          id: 'c1_u2',
          clientId: 'u2',
          clientName: 'Bob',
          lastMessage: 'No messages yet',
          unreadCount: 1,
        },
      ],
      pendingChats: [
        { id: 'c1_u1', clientName: 'Alice', unreadCount: 2, lastMessage: { text: 'Need help' } },
      ],
      totalUnread: 3,
    });
  });
});

describe('presenceService & usePresence lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers onDisconnect offline and sets online only when connected, and cleans up on unmount', async () => {
    const unsubPresence = vi.fn();
    let connectedCb: ((snap: { val: () => boolean }) => void) | undefined;

    mockOnValue.mockImplementation((_ref: unknown, cb: (snap: { val: () => boolean }) => void) => {
      connectedCb = cb;
      return unsubPresence;
    });

    const { rerender, unmount } = renderHook(({ uid }) => usePresence(uid), {
      initialProps: { uid: undefined as string | undefined },
    });
    expect(mockOnValue).not.toHaveBeenCalled();

    rerender({ uid: 'u1' });
    expect(mockOnValue).toHaveBeenCalledTimes(1);

    connectedCb?.({ val: () => false });
    expect(mockOnDisconnect).not.toHaveBeenCalled();

    connectedCb?.({ val: () => true });
    await Promise.resolve();
    expect(mockOnDisconnect).toHaveBeenCalledWith('/status/u1');
    expect(mockOnDisconnectSet).toHaveBeenCalledWith(expect.objectContaining({ state: 'offline' }));
    expect(mockSetRtdb).toHaveBeenCalledWith(
      '/status/u1',
      expect.objectContaining({ state: 'online' })
    );

    unmount();
    expect(unsubPresence).toHaveBeenCalledTimes(1);
  });

  it('subscribes to user presence and falls back to false on permission errors', () => {
    const unsub = vi.fn();
    mockOnValue.mockImplementationOnce(
      (
        _ref: unknown,
        cb: (s: { val: () => { state: string } | null }) => void,
        errCb: () => void
      ) => {
        cb({ val: () => ({ state: 'online' }) });
        errCb();
        return unsub;
      }
    );

    const onChange = vi.fn();
    const stop = subscribeUserPresence('u1', onChange);
    expect(onChange).toHaveBeenNthCalledWith(1, true);
    expect(onChange).toHaveBeenNthCalledWith(2, false);
    stop();
    expect(unsub).toHaveBeenCalledTimes(1);

    // Direct call smoke check
    const stopTracking = startPresenceTracking('u2');
    expect(typeof stopTracking).toBe('function');
  });
});
