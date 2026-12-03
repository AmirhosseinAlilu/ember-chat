import React from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  Pin,
  VolumeX,
  Users,
} from 'lucide-react';
import type {
  Conversation,
  ConversationFilter,
  MessageStatus,
  NavRailSection,
} from '../types/chat';
import type { UserProfile } from '../types/user';
import type { ReverbConnectionState } from '../lib/echo';
import { sanitizeMediaUrl } from '../utils/chatUtils';
import { SidebarHeader } from './sidebar/SidebarHeader';
import { ConnectionBadge } from './chat/ConnectionBadge';

export interface SidebarProps {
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

function renderStatusTick(status?: MessageStatus, isSelected?: boolean) {
  if (!status) return null;
  if (status === 'sending') {
    return (
      <Clock
        aria-label="Sending"
        className={`w-3.5 h-3.5 shrink-0 ${
          isSelected ? 'text-white/80' : 'text-text-muted'
        }`}
      />
    );
  }
  if (status === 'sent') {
    return (
      <Check
        aria-label="Sent"
        className={`w-3.5 h-3.5 shrink-0 ${
          isSelected ? 'text-white/80' : 'text-text-muted'
        }`}
      />
    );
  }
  if (status === 'read') {
    return (
      <CheckCheck
        aria-label="Read"
        className="w-3.5 h-3.5 shrink-0 text-[#10B981]"
      />
    );
  }
  return null;
}

export const Sidebar: React.FC<SidebarProps> = ({
  userProfile,
  onOpenProfileSettings,
  conversations,
  activeConversationId,
  onSelectConversation,
  activeFilter,
  onChangeFilter,
  activeRailSection,
  onResetRailSection,
  searchQuery,
  onSearchChange,
  onTogglePin,
  connectionState = 'connected',
  reconnectAttempt = 0,
  socketId,
  onCycleConnectionState,
  onReconnect,
}) => {
  return (
    <aside
      aria-label="Conversation list"
      className="w-full md:w-[336px] lg:w-[356px] shrink-0 bg-app-surface border-e border-app-border flex flex-col h-full select-none"
    >
      {/* Top Sticky User Identity Header, Search & Filter Tabs */}
      <SidebarHeader
        userProfile={userProfile}
        onOpenProfileSettings={onOpenProfileSettings}
        activeFilter={activeFilter}
        onChangeFilter={onChangeFilter}
        activeRailSection={activeRailSection}
        onResetRailSection={onResetRailSection}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
      />

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto divide-y divide-app-border/40 px-2 py-2 space-y-1">
        {conversations.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <p className="text-sm font-medium text-text-primary">
              No matching conversations found
            </p>
            <p className="text-xs text-text-muted leading-relaxed">
              Try a different search term or reset the filter to &ldquo;All&rdquo;.
            </p>
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const peer =
              conv.participants.find((p) => p.id !== 'me') ?? conv.participants[0];
            const isOnline =
              conv.type === 'group'
                ? conv.participants.some((p) => p.id !== 'me' && p.presence === 'online')
                : peer?.presence === 'online';

            return (
              <div
                key={conv.id}
                role="button"
                tabIndex={0}
                aria-label={`Chat with ${conv.title}`}
                onClick={() => onSelectConversation(conv.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectConversation(conv.id);
                  }
                }}
                className={`group relative w-full text-start p-3 rounded-xl transition-all duration-150 cursor-pointer flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                  isActive
                    ? 'bg-brand-mahogany text-white shadow-md ring-1 ring-[#10B981]/35'
                    : 'hover:bg-surface-hover text-text-primary'
                }`}
              >
                {/* Avatar + Presence Ring (#10B981 for online) */}
                <div className="relative shrink-0 mt-0.5">
                  <div
                    className={`w-12 h-12 rounded-full overflow-hidden p-0.5 transition-all ${
                      isOnline
                        ? 'ring-2 ring-[#10B981]'
                        : 'ring-1 ring-app-border'
                    }`}
                  >
                    <img
                      src={sanitizeMediaUrl(conv.avatarUrl)}
                      alt={conv.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover bg-surface-card"
                    />
                  </div>
                  {isOnline && (
                    <span
                      title="Online"
                      className={`absolute bottom-0 end-0 w-3.5 h-3.5 rounded-full bg-[#10B981] border-2 ${
                        isActive ? 'border-brand-mahogany' : 'border-app-surface'
                      }`}
                    />
                  )}
                </div>

                {/* Content Column */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {conv.type === 'group' && (
                        <Users
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-[#10B981]' : 'text-text-muted'
                          }`}
                        />
                      )}
                      <span
                        className={`text-sm font-semibold truncate ${
                          isActive ? 'text-white' : 'text-text-primary'
                        }`}
                      >
                        {conv.title}
                      </span>
                      {conv.isMuted && (
                        <VolumeX
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-white/75' : 'text-text-muted'
                          }`}
                        />
                      )}
                    </div>

                    <span
                      className={`text-[11px] tabular-nums shrink-0 ${
                        isActive ? 'text-white/80' : 'text-text-muted'
                      }`}
                    >
                      {conv.lastMessageTime}
                    </span>
                  </div>

                  {/* Last Message Preview & Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 min-w-0">
                      {conv.lastMessageSenderId === 'me' &&
                        renderStatusTick(conv.lastMessageStatus, isActive)}
                      <p
                        className={`text-xs truncate leading-relaxed ${
                          isActive
                            ? 'text-white/85'
                            : conv.unreadCount > 0
                            ? 'text-text-primary font-medium'
                            : 'text-text-secondary'
                        }`}
                      >
                        {conv.lastMessagePreview}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {conv.unreadCount > 0 && (
                        <span
                          aria-label={`${conv.unreadCount} unread messages`}
                          className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#3B82F6] text-white text-[11px] font-bold flex items-center justify-center tabular-nums shadow-xs"
                        >
                          {conv.unreadCount}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePin(conv.id);
                        }}
                        aria-label={
                          conv.isPinned
                            ? `Unpin ${conv.title}`
                            : `Pin ${conv.title}`
                        }
                        title={conv.isPinned ? 'Unpin conversation' : 'Pin conversation'}
                        className={`p-1 rounded-md transition-opacity ${
                          conv.isPinned
                            ? 'text-[#10B981] opacity-100'
                            : 'text-text-muted opacity-0 group-hover:opacity-100 hover:text-[#10B981]'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Sidebar Bottom Architecture Summary Strip with Live ConnectionBadge */}
      <div className="p-2.5 border-t border-app-border bg-app-canvas/70 flex items-center justify-between gap-2 text-[11px] text-text-secondary">
        <ConnectionBadge
          status={connectionState}
          reconnectAttempt={reconnectAttempt}
          socketId={socketId}
          compact
          onCycleState={onCycleConnectionState}
          onReconnect={onReconnect}
        />
        <span className="font-mono text-[10px] text-[#10B981] tabular-nums shrink-0">
          WS :8080
        </span>
      </div>
    </aside>
  );
};
