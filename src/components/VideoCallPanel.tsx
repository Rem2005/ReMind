// src/components/VideoCallPanel.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import CallEndIcon from '@mui/icons-material/CallEnd';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined';
import MicOffOutlinedIcon from '@mui/icons-material/MicOffOutlined';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import VideocamOffOutlinedIcon from '@mui/icons-material/VideocamOffOutlined';
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined';
import type { ICameraVideoTrack, IRemoteVideoTrack } from 'agora-rtc-sdk-ng';
import { useAgoraCall } from '../hooks/useAgoraCall';
import { useThemeMode } from '../hooks/useThemeMode';
import { getInitials } from '../utils/initials';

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
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        borderRadius: '12px',
        display: 'block',
      }}
    />
  );
};

interface VideoCallPanelProps {
  chatId: string;
  userId: string;
  peerName?: string;
}

const VideoCallPanel: React.FC<VideoCallPanelProps> = ({
  chatId,
  userId,
  peerName = 'Session Participant',
}) => {
  const { tokens } = useThemeMode();
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const {
    inCall,
    loading,
    canStartCall,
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
  } = useAgoraCall(chatId, userId);

  const handleConfirmLeave = async () => {
    setConfirmLeaveOpen(false);
    await leaveCall();
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <CircularProgress size={18} />
        <Typography variant="caption" sx={{ color: tokens.muted }}>
          Checking video room access...
        </Typography>
      </Box>
    );
  }

  if (error && !inCall) {
    return (
      <Alert
        severity="error"
        sx={{ py: 0.5, alignItems: 'center' }}
        action={
          <Button color="inherit" size="small" onClick={retryToken}>
            Retry
          </Button>
        }
      >
        {error}
      </Alert>
    );
  }

  if (!inCall) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          p: 1.5,
          borderRadius: '12px',
          bgcolor: tokens.wash,
          border: `1px solid ${tokens.line}`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <LockOutlinedIcon sx={{ fontSize: 17, color: tokens.accent, flexShrink: 0 }} />
          <Typography variant="body2" sx={{ color: tokens.ink, fontWeight: 500 }}>
            One-on-one video room — join whenever you are ready.
          </Typography>
        </Box>
        <Button
          variant="contained"
          size="small"
          startIcon={<VideoCallIcon />}
          onClick={() => void joinCall()}
          disabled={!canStartCall}
        >
          Start Video Call
        </Button>
      </Box>
    );
  }

  const activeRemoteWithVideo = remoteUsers.find((u) => Boolean(u.videoTrack));

  return (
    <>
      <Box
        sx={{
          position: 'relative',
          borderRadius: '16px',
          overflow: 'hidden',
          bgcolor: tokens.videoSurface,
          border: `1px solid ${tokens.videoBorder}`,
          color: '#f2f7fc',
          p: { xs: 2, sm: 2.5 },
          minHeight: { xs: 320, sm: 380 },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        {/* Top Stage Bar */}
        <Box
          sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
        >
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, color: '#d5e6f5' }}>
            <LockOutlinedIcon sx={{ fontSize: 16 }} />
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              One-on-one recovery session
            </Typography>
          </Box>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              px: 1.5,
              py: 0.5,
              borderRadius: '9999px',
              bgcolor: tokens.videoSurfaceAlt,
              border: `1px solid ${tokens.videoBorder}`,
              color: '#d5e6f5',
            }}
          >
            <SignalCellularAltIcon sx={{ fontSize: 14, color: '#4ade80' }} />
            <Typography variant="caption" sx={{ fontWeight: 500 }}>
              Connected
            </Typography>
          </Box>
        </Box>

        {/* Video Canvas / Remote Participant Centerpiece */}
        <Box
          sx={{
            position: 'relative',
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 210,
          }}
        >
          {activeRemoteWithVideo?.videoTrack ? (
            <Box sx={{ width: '100%', height: 260, borderRadius: '12px', overflow: 'hidden' }}>
              <VideoTrackPlayer track={activeRemoteWithVideo.videoTrack} />
            </Box>
          ) : (
            <Box
              sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                py: 3,
                px: 4,
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  width: 200,
                  height: 200,
                  borderRadius: '50%',
                  border: '1px solid rgba(168, 203, 237, 0.14)',
                  pointerEvents: 'none',
                },
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  width: 270,
                  height: 270,
                  borderRadius: '50%',
                  border: '1px solid rgba(168, 203, 237, 0.08)',
                  pointerEvents: 'none',
                },
              }}
            >
              <Avatar
                sx={{
                  width: 68,
                  height: 68,
                  bgcolor: '#315d89',
                  color: '#ffffff',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  mb: 1.5,
                  zIndex: 1,
                }}
              >
                {getInitials(peerName, 'MC')}
              </Avatar>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#ffffff', zIndex: 1 }}>
                {peerName}
              </Typography>
              <Typography variant="caption" sx={{ color: '#b8cce0', zIndex: 1 }}>
                {remoteUsers.length > 0 ? 'Camera off' : 'Waiting for participant video'}
              </Typography>
            </Box>
          )}

          {/* Self Picture-in-Picture Tile */}
          <Box
            sx={{
              position: { xs: 'static', sm: 'absolute' },
              right: 0,
              bottom: 0,
              width: { xs: 140, sm: 164 },
              height: { xs: 96, sm: 108 },
              borderRadius: '12px',
              overflow: 'hidden',
              bgcolor: tokens.videoSurfaceAlt,
              border: `1px solid ${tokens.videoBorder}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              mt: { xs: 1.5, sm: 0 },
              mx: { xs: 'auto', sm: 0 },
            }}
          >
            {localVideoTrack && !cameraMuted ? (
              <VideoTrackPlayer track={localVideoTrack} muted />
            ) : (
              <>
                <VideocamOffOutlinedIcon sx={{ fontSize: 20, color: '#a8cbed', mb: 0.5 }} />
                <Typography variant="caption" sx={{ color: '#b8cce0' }}>
                  You · Camera off
                </Typography>
              </>
            )}
          </Box>
        </Box>

        {/* Bottom Control Bar */}
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 1.25,
            pt: 1.5,
            borderTop: `1px solid ${tokens.videoBorder}`,
          }}
        >
          <Button
            size="small"
            onClick={() => void toggleMic()}
            startIcon={
              micMuted ? (
                <MicOffOutlinedIcon fontSize="small" />
              ) : (
                <MicNoneOutlinedIcon fontSize="small" />
              )
            }
            sx={{
              bgcolor: '#c9dcf0',
              color: '#182a3d',
              '&:hover': { bgcolor: '#d8e7f6' },
            }}
          >
            {micMuted ? 'Mic off' : 'Mic on'}
          </Button>
          <Button
            size="small"
            onClick={() => void toggleCamera()}
            startIcon={
              cameraMuted ? (
                <VideocamOffOutlinedIcon fontSize="small" />
              ) : (
                <VideocamOutlinedIcon fontSize="small" />
              )
            }
            sx={{
              bgcolor: '#c9dcf0',
              color: '#182a3d',
              '&:hover': { bgcolor: '#d8e7f6' },
            }}
          >
            {cameraMuted ? 'Camera off' : 'Camera on'}
          </Button>
          <Button
            size="small"
            startIcon={<CallEndIcon fontSize="small" />}
            onClick={() => setConfirmLeaveOpen(true)}
            sx={{
              bgcolor: tokens.videoDanger,
              color: '#ffffff',
              '&:hover': { bgcolor: tokens.videoDangerHover },
            }}
          >
            End Call
          </Button>
        </Box>
      </Box>

      {/* Figma Leave Confirmation Dialog */}
      <Dialog
        open={confirmLeaveOpen}
        onClose={() => setConfirmLeaveOpen(false)}
        aria-labelledby="leave-video-dialog-title"
      >
        <DialogTitle id="leave-video-dialog-title" sx={{ fontWeight: 700 }}>
          Leave the video room?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: tokens.muted }}>
            You can rejoin the video call at any time from this conversation.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={() => setConfirmLeaveOpen(false)}>
            Stay in room
          </Button>
          <Button variant="contained" onClick={() => void handleConfirmLeave()}>
            Leave room
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default React.memo(VideoCallPanel);
