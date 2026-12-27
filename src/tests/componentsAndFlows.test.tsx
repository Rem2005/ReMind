// src/tests/componentsAndFlows.test.tsx
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { User } from 'firebase/auth';

const {
  mockNavigate,
  mockLoginWithEmail,
  mockSignupUser,
  mockListListedCounselors,
  mockEnsureCounselorChat,
  mockSubscribeCounselorProfile,
  mockSubscribeCounselorChats,
  mockSubscribeCounselorClientCount,
  mockActivateChat,
  mockSubscribeUserPresence,
  mockFetchAgoraToken,
  mockClientOn,
  mockClientOff,
  mockClientSubscribe,
  mockClientJoin,
  mockClientPublish,
  mockClientLeave,
  mockCloseAudio,
  mockCloseVideo,
  mockCreateMicrophoneAudioTrack,
  mockCreateCameraVideoTrack,
} = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockLoginWithEmail: vi.fn(),
  mockSignupUser: vi.fn(),
  mockListListedCounselors: vi.fn(),
  mockEnsureCounselorChat: vi.fn(),
  mockSubscribeCounselorProfile: vi.fn(),
  mockSubscribeCounselorChats: vi.fn(),
  mockSubscribeCounselorClientCount: vi.fn(),
  mockActivateChat: vi.fn().mockResolvedValue(undefined),
  mockSubscribeUserPresence: vi.fn(),
  mockFetchAgoraToken: vi.fn(),
  mockClientOn: vi.fn(),
  mockClientOff: vi.fn(),
  mockClientSubscribe: vi.fn().mockResolvedValue(undefined),
  mockClientJoin: vi.fn().mockResolvedValue('u1'),
  mockClientPublish: vi.fn().mockResolvedValue(undefined),
  mockClientLeave: vi.fn().mockResolvedValue(undefined),
  mockCloseAudio: vi.fn(),
  mockCloseVideo: vi.fn(),
  mockCreateMicrophoneAudioTrack: vi.fn(),
  mockCreateCameraVideoTrack: vi.fn(),
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/authService')>();
  return {
    ...actual,
    loginWithEmail: (...args: unknown[]) => mockLoginWithEmail(...args),
    signupUser: (...args: unknown[]) => mockSignupUser(...args),
    logoutUser: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock('../services/counselorService', () => ({
  listListedCounselors: () => mockListListedCounselors(),
  saveCounselorProfile: vi.fn().mockResolvedValue(undefined),
  subscribeCounselorProfile: (...args: unknown[]) => mockSubscribeCounselorProfile(...args),
  subscribeCounselorClientCount: (...args: unknown[]) => mockSubscribeCounselorClientCount(...args),
}));

vi.mock('../services/chatService', () => ({
  ensureCounselorChat: (...args: unknown[]) => mockEnsureCounselorChat(...args),
  subscribeCounselorChats: (...args: unknown[]) => mockSubscribeCounselorChats(...args),
  subscribeUserChats: () => vi.fn(),
  activateChat: (...args: unknown[]) => mockActivateChat(...args),
}));

vi.mock('../services/presenceService', () => ({
  subscribeUserPresence: (...args: unknown[]) => mockSubscribeUserPresence(...args),
}));

vi.mock('../services/tokenService', () => ({
  fetchAgoraToken: (...args: unknown[]) => mockFetchAgoraToken(...args),
}));

vi.mock('agora-rtc-sdk-ng', () => ({
  default: {
    createClient: () => ({
      on: mockClientOn,
      off: mockClientOff,
      subscribe: mockClientSubscribe,
      join: mockClientJoin,
      publish: mockClientPublish,
      leave: mockClientLeave,
    }),
    createMicrophoneAudioTrack: (...args: unknown[]) => mockCreateMicrophoneAudioTrack(...args),
    createCameraVideoTrack: (...args: unknown[]) => mockCreateCameraVideoTrack(...args),
  },
}));

import * as useAuthModule from '../hooks/useAuth';
import { useAgoraCall } from '../hooks/useAgoraCall';
import VideoCallPanel from '../components/VideoCallPanel';
import Login from '../pages/Login';
import Signup from '../pages/Signup';
import CounselorListComponent from '../pages/CounselorListComponent';
import CounselorChatList from '../pages/CounselorChatList';
import CounselorDashboard from '../pages/CounselorDashboard';
import UserDashboard from '../pages/UserDashboard';
import ResourcesPage from '../pages/ResourcesPage';
import HomePage from '../pages/HomePage';
import { AppThemeProvider } from '../contexts/ThemeContext';

describe('useAgoraCall & VideoCallPanel edge/error handling', () => {
  const fakeUser = {
    uid: 'u1',
    getIdToken: vi.fn().mockResolvedValue('id-token'),
  } as unknown as User;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: fakeUser,
      role: 'user',
      profile: { role: 'user' },
      loading: false,
    });
    mockCreateMicrophoneAudioTrack.mockResolvedValue({ close: mockCloseAudio });
    mockCreateCameraVideoTrack.mockResolvedValue({
      close: mockCloseVideo,
      play: vi.fn(),
      stop: vi.fn(),
    });
  });

  it('handles remote audio/video publish, unpublish, and joinCall failure cleanup', async () => {
    const handlers: Record<string, (...args: unknown[]) => void | Promise<void>> = {};
    mockClientOn.mockImplementation(
      (event: string, cb: (...args: unknown[]) => void | Promise<void>) => {
        handlers[event] = cb;
      }
    );
    mockFetchAgoraToken.mockResolvedValueOnce({
      token: '007tok',
      appId: '00000000000000000000000000000001',
      uid: 'u1',
      expiresIn: 3600,
    });

    const { result } = renderHook(() => useAgoraCall('c1_u1', 'u1'));
    await waitFor(() => expect(result.current.canStartCall).toBe(true));

    const playAudio = vi.fn();
    const remoteVideo = { play: vi.fn(), stop: vi.fn() };

    await act(async () => {
      await handlers['user-published']?.({ uid: 'c1', audioTrack: { play: playAudio } }, 'audio');
      await handlers['user-published']?.({ uid: 'c1', videoTrack: remoteVideo }, 'video');
      await handlers['user-published']?.({ uid: 'c1' }, 'datachannel');
    });

    expect(mockClientSubscribe).toHaveBeenCalledTimes(2);
    expect(playAudio).toHaveBeenCalledTimes(1);
    expect(result.current.remoteUsers).toHaveLength(1);

    await act(async () => {
      handlers['user-unpublished']?.({ uid: 'c1' }, 'video');
    });
    expect(result.current.remoteUsers).toHaveLength(0);

    // Join failure rolls back local tracks and sets user-facing error
    mockClientPublish.mockRejectedValueOnce(new Error('publish failed'));
    await act(async () => {
      await result.current.joinCall();
    });

    expect(mockCloseAudio).toHaveBeenCalledTimes(1);
    expect(mockCloseVideo).toHaveBeenCalledTimes(1);
    expect(result.current.inCall).toBe(false);
    expect(result.current.error).toBe('Failed to start call. Please try again.');
  });

  it('renders token fetch error with retry recovery and start/end call flow in VideoCallPanel', async () => {
    mockFetchAgoraToken.mockRejectedValueOnce(new Error('Token denied')).mockResolvedValueOnce({
      token: '007tok',
      appId: '00000000000000000000000000000001',
      uid: 'u1',
      expiresIn: 3600,
    });
    render(<VideoCallPanel chatId="c1_u1" userId="u1" />);

    await waitFor(() => expect(screen.getByText('Token denied')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start Video Call' })).toBeEnabled()
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start Video Call' }));

    await waitFor(() =>
      expect(screen.getByText('One-on-one recovery session')).toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole('button', { name: 'End Call' }));

    await waitFor(() => expect(screen.getByText('Leave the video room?')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Stay in room' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('One-on-one recovery session')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'End Call' }));
    await waitFor(() => expect(screen.getByText('Leave the video room?')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Leave room' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start Video Call' })).toBeInTheDocument()
    );
  });
});

describe('Auth pages and dashboards loading/empty/error states', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Login renders validation errors and navigates by role', async () => {
    mockLoginWithEmail.mockRejectedValueOnce(
      new Error('Invalid email or password. Please try again.')
    );
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'u@test.com' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() =>
      expect(screen.getByText('Invalid email or password. Please try again.')).toBeInTheDocument()
    );

    mockLoginWithEmail.mockResolvedValueOnce('counselor');
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/counselor-dashboard'));
  });

  it('Signup displays notice about admin-provisioned counselors and navigates to /user-dashboard', async () => {
    mockSignupUser.mockResolvedValueOnce(undefined);
    render(
      <MemoryRouter>
        <Signup />
      </MemoryRouter>
    );

    expect(
      screen.getByText('Counselor accounts are verified and provisioned by an administrator.')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Alice' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'a@test.com' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/user-dashboard'));
  });

  it('CounselorListComponent handles empty state, error state, and chat start', async () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: { uid: 'u1' } as User,
      role: 'user',
      profile: { role: 'user' },
      loading: false,
    });

    mockListListedCounselors.mockResolvedValueOnce([]);
    const { unmount } = render(
      <MemoryRouter>
        <CounselorListComponent />
      </MemoryRouter>
    );
    await waitFor(() =>
      expect(screen.getByText('No counselors are currently listed.')).toBeInTheDocument()
    );
    unmount();

    mockListListedCounselors.mockResolvedValueOnce([
      { id: 'c1', name: 'Dr. Patel', specialization: 'Trauma', bio: 'Bio', isListed: true },
    ]);
    mockEnsureCounselorChat.mockResolvedValueOnce('c1_u1');

    render(
      <MemoryRouter>
        <CounselorListComponent />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText('Dr. Patel')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Start Chat' }));

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith('/chat/c1_u1', {
        state: { recipientName: 'Dr. Patel' },
      })
    );
  });

  it('CounselorChatList renders empty state and cleans up RTDB presence listeners', async () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: { uid: 'c1' } as User,
      role: 'counselor',
      profile: { role: 'counselor' },
      loading: false,
    });

    const unsubPresence = vi.fn();
    mockSubscribeUserPresence.mockReturnValue(unsubPresence);
    mockSubscribeCounselorChats.mockImplementationOnce(
      (_uid: string, onData: (d: unknown) => void) => {
        onData({ chats: [], pendingChats: [], totalUnread: 0 });
        return vi.fn();
      }
    );

    const { unmount } = render(
      <MemoryRouter>
        <CounselorChatList />
      </MemoryRouter>
    );
    await waitFor(() =>
      expect(screen.getByText('You have no active chats yet.')).toBeInTheDocument()
    );
    unmount();

    mockSubscribeCounselorChats.mockImplementationOnce(
      (_uid: string, onData: (d: unknown) => void) => {
        onData({
          chats: [
            { id: 'c1_u1', clientId: 'u1', clientName: 'Alice', lastMessage: 'Hi', unreadCount: 2 },
          ],
          pendingChats: [],
          totalUnread: 2,
        });
        return vi.fn();
      }
    );

    const rendered = render(
      <MemoryRouter>
        <CounselorChatList />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText('Chat with Alice')).toBeInTheDocument());
    rendered.unmount();
    expect(unsubPresence).toHaveBeenCalledTimes(1);
  });

  it('CounselorDashboard gates unlisted counselors to profile form and opens pending chats when listed', async () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: { uid: 'c1', email: 'c1@test.com' } as User,
      role: 'counselor',
      profile: { role: 'counselor' },
      loading: false,
    });

    mockSubscribeCounselorProfile.mockImplementationOnce(
      (_uid: string, onData: (d: unknown) => void) => {
        onData(null);
        return vi.fn();
      }
    );

    const { unmount } = render(
      <MemoryRouter>
        <CounselorDashboard />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText('Complete Your Profile')).toBeInTheDocument());
    unmount();

    mockSubscribeCounselorProfile.mockImplementationOnce(
      (_uid: string, onData: (d: unknown) => void) => {
        onData({ id: 'c1', name: 'Dr. Patel', specialization: 'Trauma', isListed: true });
        return vi.fn();
      }
    );
    mockSubscribeCounselorChats.mockImplementationOnce(
      (_uid: string, onData: (d: unknown) => void) => {
        onData({
          chats: [],
          pendingChats: [
            { id: 'c1_u1', clientName: 'Alice', unreadCount: 1, lastMessage: { text: 'Help' } },
          ],
          totalUnread: 1,
        });
        return vi.fn();
      }
    );
    mockSubscribeCounselorClientCount.mockImplementationOnce(
      (_uid: string, onCount: (n: number) => void) => {
        onCount(3);
        return vi.fn();
      }
    );

    render(
      <MemoryRouter>
        <CounselorDashboard />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('New request from Alice')).toBeInTheDocument());
    fireEvent.click(screen.getByText('New request from Alice'));

    await waitFor(() => expect(mockActivateChat).toHaveBeenCalledWith('c1_u1'));
    expect(mockNavigate).toHaveBeenCalledWith('/counselor-chat/c1_u1', {
      state: { clientName: 'Alice' },
    });
  });

  it('UserDashboard renders honest Mood Tracking Coming Soon state and switches to Resources with noreferrer links', async () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: { uid: 'u1', email: 'u1@test.com' } as User,
      role: 'user',
      profile: { name: 'Alice', role: 'user' },
      loading: false,
    });

    render(
      <MemoryRouter>
        <UserDashboard />
      </MemoryRouter>
    );

    expect(screen.getByText('Welcome, Alice!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mood Tracking Coming Soon' })).toBeDisabled();

    fireEvent.click(screen.getAllByRole('button', { name: 'Resources' })[0]);
    await waitFor(() => expect(screen.getByText('Mental Health Resources')).toBeInTheDocument());

    const resourceLinks = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('target') === '_blank');
    expect(resourceLinks.length).toBeGreaterThan(0);
    for (const link of resourceLinks) {
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('HomePage renders Figma sections and toggles light/dark theme', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: null,
      role: null,
      profile: null,
      loading: false,
    });

    render(
      <AppThemeProvider>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </AppThemeProvider>
    );

    expect(
      screen.getByRole('heading', { name: /A little more room to breathe/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Support that meets you where you are.')).toBeInTheDocument();
    expect(screen.getByText('Your space is yours.')).toBeInTheDocument();

    const toggleBtn = screen.getByRole('button', { name: 'Switch to dark mode' });
    fireEvent.click(toggleBtn);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }));
    expect(document.documentElement.dataset.theme).toBe('light');
  }, 15000);

  it('ResourcesPage renders curated guides with safe external link attributes', () => {
    render(<ResourcesPage />);
    expect(screen.getByText('Mental Health Resources')).toBeInTheDocument();
    for (const link of screen.getAllByRole('link')) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });
});
