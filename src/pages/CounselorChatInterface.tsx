// src/pages/CounselorChatInterface.tsx
import React from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import ChatRoom from '../components/ChatRoom';

const CounselorChatInterface: React.FC = () => {
  const { chatId } = useParams<{ chatId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const clientName = (location.state as { clientName?: string } | null)?.clientName;

  return (
    <ChatRoom
      chatId={chatId}
      role="counselor"
      initialPeerName={clientName}
      onBack={() => navigate('/counselor-dashboard')}
    />
  );
};

export default CounselorChatInterface;
