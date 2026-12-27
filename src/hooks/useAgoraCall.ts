// src/hooks/useAgoraCall.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import AgoraRTC, {
  type IAgoraRTCClient,
  type IAgoraRTCRemoteUser,
  type ICameraVideoTrack,
  type IMicrophoneAudioTrack,
} from 'agora-rtc-sdk-ng';
import { env } from '../config/env';
import { useAuth } from './useAuth';
import { fetchAgoraToken } from '../services/tokenService';

export interface UseAgoraCallResult {
  inCall: boolean;
  loading: boolean;
  canStartCall: boolean;
  micMuted: boolean;
  cameraMuted: boolean;
  error: string | null;
  localVideoTrack: ICameraVideoTrack | null;
  remoteUsers: IAgoraRTCRemoteUser[];
  joinCall: () => Promise<void>;
  leaveCall: () => Promise<void>;
  toggleMic: () => Promise<void>;
  toggleCamera: () => Promise<void>;
  retryToken: () => void;
}

export function useAgoraCall(chatId: string, userId: string): UseAgoraCallResult {
  const { user } = useAuth();
  const [inCall, setInCall] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraMuted, setCameraMuted] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [appId, setAppId] = useState<string | null>(env.agoraAppId);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tokenAttempt, setTokenAttempt] = useState(0);
  const [remoteUsers, setRemoteUsers] = useState<IAgoraRTCRemoteUser[]>([]);
  const [localVideoTrack, setLocalVideoTrack] = useState<ICameraVideoTrack | null>(null);

  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const localVideoTrackRef = useRef<ICameraVideoTrack | null>(null);
  const localAudioTrackRef = useRef<IMicrophoneAudioTrack | null>(null);
  const joiningRef = useRef(false);

  const closeLocalTracks = useCallback(() => {
    if (localAudioTrackRef.current) {
      localAudioTrackRef.current.close();
      localAudioTrackRef.current = null;
    }
    if (localVideoTrackRef.current) {
      localVideoTrackRef.current.close();
      localVideoTrackRef.current = null;
    }
    setLocalVideoTrack(null);
    setMicMuted(false);
    setCameraMuted(false);
  }, []);

  useEffect(() => {
    if (!chatId || !userId || !user) {
      setError('Invalid chat or user ID.');
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setLoading(true);

    const loadToken = async () => {
      try {
        const idToken = await user.getIdToken();
        const data = await fetchAgoraToken(chatId, idToken, controller.signal);
        if (!active) return;
        setToken(data.token);
        setAppId((prev) => prev || data.appId);
        setError(null);
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Could not connect to call server.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadToken();

    return () => {
      active = false;
      controller.abort();
    };
  }, [chatId, userId, user, tokenAttempt]);

  useEffect(() => {
    const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
    clientRef.current = client;

    const handleUserPublished = async (
      remoteUser: IAgoraRTCRemoteUser,
      mediaType: 'audio' | 'video' | 'datachannel'
    ) => {
      if (mediaType !== 'audio' && mediaType !== 'video') return;
      await client.subscribe(remoteUser, mediaType);
      if (mediaType === 'audio') {
        remoteUser.audioTrack?.play();
      }
      if (mediaType === 'video') {
        setRemoteUsers((prev) => [...prev.filter((u) => u.uid !== remoteUser.uid), remoteUser]);
      }
    };

    const handleUserUnpublished = (
      remoteUser: IAgoraRTCRemoteUser,
      mediaType: 'audio' | 'video' | 'datachannel'
    ) => {
      if (mediaType === 'video') {
        setRemoteUsers((prev) => prev.filter((u) => u.uid !== remoteUser.uid));
      }
    };

    client.on('user-published', handleUserPublished);
    client.on('user-unpublished', handleUserUnpublished);

    return () => {
      client.off('user-published', handleUserPublished);
      client.off('user-unpublished', handleUserUnpublished);
      closeLocalTracks();
      void client.leave().catch(() => undefined);
    };
  }, [closeLocalTracks]);

  const joinCall = useCallback(async () => {
    const client = clientRef.current;
    if (!client || !token || !appId || !chatId || joiningRef.current || inCall) return;
    joiningRef.current = true;
    try {
      await client.join(appId, chatId, token, userId || null);
      const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      const videoTrack = await AgoraRTC.createCameraVideoTrack();
      localAudioTrackRef.current = audioTrack;
      localVideoTrackRef.current = videoTrack;
      setLocalVideoTrack(videoTrack);
      setMicMuted(false);
      setCameraMuted(false);
      await client.publish([audioTrack, videoTrack]);
      setInCall(true);
      setError(null);
    } catch {
      closeLocalTracks();
      await client.leave().catch(() => undefined);
      setError('Failed to start call. Please try again.');
    } finally {
      joiningRef.current = false;
    }
  }, [appId, chatId, closeLocalTracks, inCall, token, userId]);

  const leaveCall = useCallback(async () => {
    closeLocalTracks();
    if (clientRef.current) {
      await clientRef.current.leave().catch(() => undefined);
    }
    setInCall(false);
    setRemoteUsers([]);
  }, [closeLocalTracks]);

  const toggleMic = useCallback(async () => {
    const track = localAudioTrackRef.current;
    if (!track || typeof track.setEnabled !== 'function') return;
    const nextMuted = !micMuted;
    await track.setEnabled(!nextMuted);
    setMicMuted(nextMuted);
  }, [micMuted]);

  const toggleCamera = useCallback(async () => {
    const track = localVideoTrackRef.current;
    if (!track || typeof track.setEnabled !== 'function') return;
    const nextMuted = !cameraMuted;
    await track.setEnabled(!nextMuted);
    setCameraMuted(nextMuted);
  }, [cameraMuted]);

  const retryToken = useCallback(() => {
    setError(null);
    setTokenAttempt((count) => count + 1);
  }, []);

  return {
    inCall,
    loading,
    canStartCall: Boolean(token && appId),
    micMuted,
    cameraMuted,
    error,
    localVideoTrack,
    remoteUsers,
    joinCall,
    leaveCall,
    toggleMic,
    toggleCamera,
    retryToken,
  };
}
