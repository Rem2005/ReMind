// src/pages/UserChatInterface.tsx
import React from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import ChatRoom from '../components/ChatRoom';

const UserChatInterface: React.FC = () => {
  const { chatId } = useParams<{ chatId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const recipientName = (location.state as { recipientName?: string } | null)?.recipientName;

  return (
    <ChatRoom
      chatId={chatId}
      role="user"
      initialPeerName={recipientName}
      onBack={() => navigate('/user-dashboard')}
    />
  );
};

export default UserChatInterface;
