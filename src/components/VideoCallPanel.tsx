// src/components/VideoCallPanel.tsx
import React, { useEffect, useRef } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import type { ICameraVideoTrack, IRemoteVideoTrack } from 'agora-rtc-sdk-ng';
import { useAgoraCall } from '../hooks/useAgoraCall';

interface VideoTrackPlayerProps {
  track: ICameraVideoTrack | IRemoteVideoTrack;
  muted?: boolean;
}

const VideoTrackPlayer: React.FC<VideoTrackPlayerProps> = ({ track, muted = false }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const node = videoRef.current;
    if (node) {
      track.play(node);
    }
    return () => {
      track.stop();
    };
  }, [track]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={muted}
      style={{ width: '100%', maxWidth: '300px', borderRadius: '8px' }}
    />
  );
};

interface VideoCallPanelProps {
  chatId: string;
  userId: string;
}

const VideoCallPanel: React.FC<VideoCallPanelProps> = ({ chatId, userId }) => {
  const {
    inCall,
    loading,
    canStartCall,
    error,
    localVideoTrack,
    remoteUsers,
    joinCall,
    leaveCall,
  } = useAgoraCall(chatId, userId);

  if (loading) return <CircularProgress size={24} />;
  if (error) return <Typography color="error">{error}</Typography>;

  return (
    <Box sx={{ mt: 2 }}>
      {inCall ? (
        <Box>
          <Typography variant="body2">Video Call in Progress</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            {localVideoTrack && <VideoTrackPlayer track={localVideoTrack} muted />}
            {remoteUsers.map((remoteUser) =>
              remoteUser.videoTrack ? (
                <VideoTrackPlayer key={remoteUser.uid} track={remoteUser.videoTrack} />
              ) : null
            )}
          </Box>
          <Button variant="outlined" color="error" onClick={() => void leaveCall()} sx={{ mt: 1 }}>
            End Call
          </Button>
        </Box>
      ) : (
        <Button
          variant="contained"
          startIcon={<VideoCallIcon />}
          onClick={() => void joinCall()}
          disabled={!canStartCall}
        >
          Start Video Call
        </Button>
      )}
    </Box>
  );
};

export default React.memo(VideoCallPanel);
