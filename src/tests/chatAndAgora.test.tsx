// src/tests/chatAndAgora.test.tsx
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { User } from 'firebase/auth';

const {
  mockAddDoc,
  mockUpdateDoc,
  mockCollection,
  mockDoc,
  mockIncrement,
  mockServerTimestamp,
  mockOnSnapshot,
  mockCloseAudio,
  mockCloseVideo,
  mockClientLeave,
  mockClientJoin,
  mockClientPublish,
  mockClientOn,
  mockClientOff,
  mockCreateClient,
} = vi.hoisted(() => {
  const closeAudio = vi.fn();
  const closeVideo = vi.fn();
  const leave = vi.fn().mockResolvedValue(undefined);
  const join = vi.fn().mockResolvedValue('u1');
  const publish = vi.fn().mockResolvedValue(undefined);
  const on = vi.fn();
  const off = vi.fn();
  return {
    mockAddDoc: vi.fn().mockResolvedValue({ id: 'msg1' }),
    mockUpdateDoc: vi.fn().mockResolvedValue(undefined),
    mockCollection: vi.fn((_db: unknown, ...segments: string[]) => segments.join('/')),
    mockDoc: vi.fn((_db: unknown, ...segments: string[]) => segments.join('/')),
    mockIncrement: vi.fn((n: number) => ({ __increment: n })),
    mockServerTimestamp: vi.fn(() => ({ __serverTimestamp: true })),
    mockOnSnapshot: vi.fn(),
    mockCloseAudio: closeAudio,
    mockCloseVideo: closeVideo,
    mockClientLeave: leave,
    mockClientJoin: join,
    mockClientPublish: publish,
    mockClientOn: on,
    mockClientOff: off,
    mockCreateClient: vi.fn(() => ({
      join,
      publish,
      leave,
      on,
      off,
      subscribe: vi.fn(),
    })),
  };
});

vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  return {
    ...actual,
    addDoc: (...args: Parameters<typeof actual.addDoc>) => mockAddDoc(...args),
    updateDoc: (...args: Parameters<typeof actual.updateDoc>) => mockUpdateDoc(...args),
    collection: (...args: Parameters<typeof actual.collection>) => mockCollection(...args),
    doc: (...args: Parameters<typeof actual.doc>) => mockDoc(...args),
    query: vi.fn((col: unknown) => col),
    orderBy: vi.fn((field: string) => ({ __orderBy: field })),
    limit: vi.fn((n: number) => ({ __limit: n })),
    startAfter: vi.fn((cursor: unknown) => ({ __startAfter: cursor })),
    increment: (n: number) => mockIncrement(n),
    serverTimestamp: () => mockServerTimestamp(),
    onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
  };
});

vi.mock('agora-rtc-sdk-ng', () => ({
  default: {
    createClient: () => mockCreateClient(),
    createMicrophoneAudioTrack: vi.fn().mockResolvedValue({ close: mockCloseAudio }),
    createCameraVideoTrack: vi.fn().mockResolvedValue({
      close: mockCloseVideo,
      play: vi.fn(),
      stop: vi.fn(),
    }),
  },
}));

vi.mock('../services/tokenService', () => ({
  fetchAgoraToken: vi.fn().mockResolvedValue({
    token: '007validtoken',
    appId: '00000000000000000000000000000001',
    uid: 'u1',
    expiresIn: 3600,
  }),
}));

import { buildChatId, markChatRead, sendChatMessage } from '../services/chatService';
import { useAgoraCall } from '../hooks/useAgoraCall';
import * as useAuthModule from '../hooks/useAuth';
import ChatRoom from '../components/ChatRoom';

describe('chatService symmetric updates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds deterministic sorted chat IDs', () => {
    expect(buildChatId('userB', 'counselorA')).toBe('counselorA_userB');
    expect(buildChatId('counselorA', 'userB')).toBe('counselorA_userB');
  });

  it('updates lastMessage and increments counselorUnreadCount when a user sends a message', async () => {
    await sendChatMessage({
      chatId: 'c1_u1',
      senderId: 'u1',
      senderRole: 'user',
      text: '  Hello counselor  ',
    });

    expect(mockAddDoc).toHaveBeenCalledWith('chats/c1_u1/messages', {
      text: 'Hello counselor',
      senderId: 'u1',
      timestamp: { __serverTimestamp: true },
    });
    expect(mockUpdateDoc).toHaveBeenCalledWith('chats/c1_u1', {
      lastMessage: { text: 'Hello counselor', timestamp: { __serverTimestamp: true } },
      counselorUnreadCount: { __increment: 1 },
    });
  });

  it('marks unread counters symmetrically on open', async () => {
    await markChatRead('c1_u1', 'user');
    expect(mockUpdateDoc).toHaveBeenCalledWith('chats/c1_u1', { userUnreadCount: 0 });

    await markChatRead('c1_u1', 'counselor');
    expect(mockUpdateDoc).toHaveBeenCalledWith('chats/c1_u1', {
      status: 'active',
      counselorUnreadCount: 0,
    });
  });
});

describe('useAgoraCall lifecycle cleanup', () => {
  const fakeUser = {
    uid: 'u1',
    getIdToken: vi.fn().mockResolvedValue('firebase-id-token'),
  } as unknown as User;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: fakeUser,
      role: 'user',
      profile: { role: 'user' },
      loading: false,
    });
  });

  it('creates Agora client once and cleans up tracks + leaves channel on unmount', async () => {
    const { result, unmount } = renderHook(() => useAgoraCall('c1_u1', 'u1'));

    await waitFor(() => expect(result.current.canStartCall).toBe(true));
    expect(mockCreateClient).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.joinCall();
    });

    expect(result.current.inCall).toBe(true);
    expect(mockClientOn).toHaveBeenCalledTimes(2);
    expect(mockClientJoin).toHaveBeenCalledTimes(1);
    expect(mockClientPublish).toHaveBeenCalledTimes(1);
    unmount();

    expect(mockCloseAudio).toHaveBeenCalledTimes(1);
    expect(mockCloseVideo).toHaveBeenCalledTimes(1);
    expect(mockClientLeave).toHaveBeenCalledTimes(1);
    expect(mockClientOff).toHaveBeenCalledTimes(2);
  });
});

describe('ChatRoom component', () => {
  const fakeUser = {
    uid: 'u1',
    getIdToken: vi.fn().mockResolvedValue('firebase-id-token'),
  } as unknown as User;

  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: fakeUser,
      role: 'user',
      profile: { role: 'user' },
      loading: false,
    });
    mockOnSnapshot.mockImplementation(() => vi.fn());
  });

  it('submits messages and displays errors cleanly if sending fails', async () => {
    mockAddDoc.mockRejectedValueOnce(new Error('Network error'));

    render(<ChatRoom chatId="c1_u1" role="user" initialPeerName="Dr. Patel" />);

    expect(screen.getByText('Chat with Dr. Patel')).toBeInTheDocument();

    const input = screen.getByLabelText('Message input');
    fireEvent.change(input, { target: { value: 'Hi there' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => {
      expect(screen.getByText('Failed to send message. Please try again.')).toBeInTheDocument();
    });
  });

  it('invokes onBack navigation and disables Send for blank input', () => {
    const onBack = vi.fn();
    render(<ChatRoom chatId="c1_u1" role="user" initialPeerName="Dr. Patel" onBack={onBack} />);

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Back to dashboard' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
