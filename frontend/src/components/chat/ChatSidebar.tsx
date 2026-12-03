import React from 'react';
import { Sidebar } from '../Sidebar';
import type {
  Conversation,
  ConversationFilter,
  NavRailSection,
} from '../../types/chat';
import type { UserProfile } from '../../types/user';
import type { ReverbConnectionState } from '../../lib/echo';

export interface ChatSidebarProps {
  userProfile: UserProfile;
  onOpenProfileSettings: () => void;
  conversations: Conversation[];
  activeConversationId: string;
  onSelectConversation: (conversationId: string) => void;
  activeFilter: ConversationFilter;
  onChangeFilter: (filter: ConversationFilter) => void;
  activeRailSection: NavRailSection;
  onResetRailSection: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onTogglePin: (conversationId: string) => void;
  connectionState?: ReverbConnectionState;
  reconnectAttempt?: number;
  socketId?: string;
  onCycleConnectionState?: (next: ReverbConnectionState) => void;
  onReconnect?: () => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = (props) => {
  return <Sidebar {...props} />;
};
