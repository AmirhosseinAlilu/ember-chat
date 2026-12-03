import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Bot, History, Loader2, Radio } from 'lucide-react';
import type {
  Conversation,
  Message,
  MessageAttachment,
  ReplyReference,
  TypingEvent,
  User,
} from '../../types/chat';
import type { ReverbConnectionState } from '../../lib/echo';
import { groupMessagesForStream } from '../../utils/chatUtils';
import { ChatHeader } from '../ChatHeader';
import { MessageBubble } from '../MessageBubble';
import { MessageComposer } from '../MessageComposer';

export interface ChatWindowProps {
  currentUser: User;
  usersById: Record<string, User>;
  conversation: Conversation;
  messages: Message[];
  onlineUsers: User[];
  typingStatus: TypingEvent | null;
  isSimulatingDemo: boolean;
  onTriggerDemoIncoming: () => void;
  connectionState?: ReverbConnectionState;
  reconnectAttempt?: number;
  socketId?: string;
  onCycleConnectionState?: (next: ReverbConnectionState) => void;
  onReconnect?: () => void;
  isSearchOpen: boolean;
  onToggleSearch: () => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  isInfoDrawerOpen: boolean;
  onToggleInfoDrawer: () => void;
  onOpenTelemetry: () => void;
  onOpenGroupSettings?: () => void;
  isLoadingOlder: boolean;
  onLoadOlderMessages: () => void;
  replyingTo: ReplyReference | null;
  onSetReplyingTo: (ref: ReplyReference | null) => void;
  onSendMessage: (content: string, attachments?: MessageAttachment[]) => void;
  onToggleReaction?: (messageId: string, emoji: string) => void;
  onUserTyping: () => void;
  onPreviewImage: (url: string, title: string) => void;
  onBackToMobileList?: () => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  currentUser,
  usersById,
  conversation,
  messages,
  onlineUsers,
  typingStatus,
  isSimulatingDemo,
  onTriggerDemoIncoming,
  connectionState = 'connected',
  reconnectAttempt = 0,
  socketId,
  onCycleConnectionState,
  onReconnect,
  isSearchOpen,
  onToggleSearch,
  searchQuery,
  onSearchQueryChange,
  isInfoDrawerOpen,
  onToggleInfoDrawer,
  onOpenTelemetry,
  onOpenGroupSettings,
  isLoadingOlder,
  onLoadOlderMessages,
  replyingTo,
  onSetReplyingTo,
  onSendMessage,
  onToggleReaction,
  onUserTyping,
  onPreviewImage,
  onBackToMobileList,
}) => {
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState<boolean>(false);
  const messageViewportRef = useRef<HTMLDivElement | null>(null);
  const prevMessageCountRef = useRef<number>(messages.length);

  const messageClusters = useMemo(
    () => groupMessagesForStream(messages),
    [messages]
  );

  useEffect(() => {
    const el = messageViewportRef.current;
    if (!el) return;
    if (messages.length >= prevMessageCountRef.current) {
      el.scrollTop = el.scrollHeight;
    }
    prevMessageCountRef.current = messages.length;
  }, [conversation.id, messages.length]);

  const handleViewportScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (target.scrollTop <= 18 && conversation.hasMoreHistory && !isLoadingOlder) {
      onLoadOlderMessages();
    }
    const distanceFromBottom =
      target.scrollHeight - target.scrollTop - target.clientHeight;
    setShowScrollBottomBtn(distanceFromBottom > 240);
  };

  const scrollToBottom = () => {
    const el = messageViewportRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  };

  const scrollToMessageById = (messageId: string) => {
    const target = document.getElementById(`msg-${messageId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <main
      aria-label="Active chat viewport"
      className="flex-1 flex flex-col h-full min-w-0 bg-app-canvas relative"
    >
      {/* Glassmorphic Header */}
      <ChatHeader
        conversation={conversation}
        onlineUsers={onlineUsers}
        typingStatus={typingStatus}
        isSimulatingDemo={isSimulatingDemo}
        onTriggerDemoIncoming={onTriggerDemoIncoming}
        connectionState={connectionState}
        reconnectAttempt={reconnectAttempt}
        socketId={socketId}
        onCycleConnectionState={onCycleConnectionState}
        onReconnect={onReconnect}
        isSearchOpen={isSearchOpen}
        onToggleSearch={onToggleSearch}
        searchQuery={searchQuery}
        onSearchQueryChange={onSearchQueryChange}
        isInfoDrawerOpen={isInfoDrawerOpen}
        onToggleInfoDrawer={onToggleInfoDrawer}
        onOpenTelemetry={onOpenTelemetry}
        onOpenGroupSettings={onOpenGroupSettings}
        onBackToMobileList={onBackToMobileList}
      />

      {/* Scrollable Message Stream */}
      <div
        ref={messageViewportRef}
        onScroll={handleViewportScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 relative"
      >
        {/* Cursor Pagination Top Trigger */}
        <div className="flex flex-col items-center justify-center py-2">
          {isLoadingOlder ? (
            <div
              role="status"
              aria-label="Loading older messages"
              className="w-full max-w-md space-y-2 p-3 rounded-2xl bg-app-surface/85 border border-app-border"
            >
              <div className="flex items-center justify-center gap-2 text-xs text-accent-emerald font-medium">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Fetching older history via Cursor Pagination...</span>
              </div>
              <div className="h-3 w-3/4 bg-app-border rounded animate-pulse mx-auto" />
            </div>
          ) : conversation.hasMoreHistory ? (
            <button
              type="button"
              onClick={onLoadOlderMessages}
              className="px-3.5 py-1.5 rounded-xl bg-app-surface hover:bg-surface-hover text-muted-gray hover:text-accent-emerald border border-app-border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-accent-emerald" />
              <span>Load Older Messages (Cursor Pagination)</span>
            </button>
          ) : (
            <span className="text-[11px] text-muted-gray">
              Beginning of conversation history with {conversation.title}
            </span>
          )}
        </div>

        {/* Date Clusters & Message Bubbles */}
        {messageClusters.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="text-sm font-semibold text-text-primary">
              No messages match your search query
            </p>
            <p className="text-xs text-muted-gray">
              Try a different keyword or clear the search bar.
            </p>
          </div>
        ) : (
          messageClusters.map((cluster) => (
            <section
              key={cluster.dateLabel}
              aria-label={`Messages from ${cluster.dateLabel}`}
              className="space-y-1"
            >
              {/* Date Separator Divider */}
              <div className="flex items-center gap-3 my-4 select-none">
                <div className="h-px flex-1 bg-app-border" />
                <span className="text-xs font-semibold text-muted-gray">
                  {cluster.dateLabel}
                </span>
                <div className="h-px flex-1 bg-app-border" />
              </div>

              {cluster.items.map(({ message, isFirstInGroup, isLastInGroup }) => {
                const isOwn = message.senderId === currentUser.id;
                const sender = usersById[message.senderId];
                return (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    sender={sender}
                    isOwn={isOwn}
                    isGroupChat={conversation.type === 'group'}
                    isFirstInGroup={isFirstInGroup}
                    isLastInGroup={isLastInGroup}
                    onReply={(ref) => onSetReplyingTo(ref)}
                    onToggleReaction={onToggleReaction}
                    onScrollToMessage={scrollToMessageById}
                    onPreviewImage={onPreviewImage}
                  />
                );
              })}
            </section>
          ))
        )}

        {/* Live Whisper Typing Bubble in Stream when peer is typing (Left aligned in LTR) */}
        {typingStatus?.isTyping && (
          <div className="flex items-center justify-start gap-2.5 mt-3">
            <div className="px-4 py-2.5 rounded-2xl rounded-es-sm bg-app-surface border border-accent-emerald/45 text-xs text-accent-emerald flex items-center gap-2 shadow-xs">
              <span className="font-medium">
                {typingStatus.userName} is typing
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-emerald animate-typing-dot-1" />
                <span className="w-1.5 h-1.5 rounded-full bg-accent-emerald animate-typing-dot-2" />
                <span className="w-1.5 h-1.5 rounded-full bg-accent-emerald animate-typing-dot-3" />
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Floating Simulated Real-Time Toggle */}
      <div className="absolute bottom-20 end-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={onTriggerDemoIncoming}
          disabled={isSimulatingDemo}
          className="px-3.5 py-2 rounded-xl bg-app-surface/95 backdrop-blur-md hover:bg-brand-indigo text-text-primary hover:text-white border border-brand-indigo/50 shadow-cyber-glass text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-emerald"
        >
          {isSimulatingDemo ? (
            <>
              <Radio className="w-4 h-4 text-accent-emerald animate-spin shrink-0" />
              <span>Peer typing via WebSocket...</span>
            </>
          ) : (
            <>
              <Bot className="w-4 h-4 text-accent-emerald shrink-0" />
              <span>Simulate Bot Typing &amp; WS Reply</span>
            </>
          )}
        </button>
      </div>

      {/* Floating Scroll-to-Bottom Button */}
      {showScrollBottomBtn && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to latest message"
          className="absolute bottom-20 start-6 z-10 w-10 h-10 rounded-full bg-brand-indigo text-white border border-brand-violet/50 shadow-lg flex items-center justify-center hover:bg-brand-violet transition-colors"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      {/* Rich Message Composer */}
      <MessageComposer
        onSendMessage={onSendMessage}
        onUserTyping={onUserTyping}
        replyingTo={replyingTo}
        onCancelReply={() => onSetReplyingTo(null)}
      />
    </main>
  );
};
