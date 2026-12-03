import React from 'react';
import {
  Activity,
  ArrowLeft,
  Info,
  Radio,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { Conversation, TypingEvent, User } from '../types/chat';
import type { ReverbConnectionState } from '../lib/echo';
import { sanitizeMediaUrl } from '../utils/chatUtils';
import { ConnectionBadge } from './chat/ConnectionBadge';

interface ChatHeaderProps {
  conversation: Conversation;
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
  onBackToMobileList?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  conversation,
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
  onBackToMobileList,
}) => {
  const peer =
    conversation.participants.find((p) => p.id !== 'me') ??
    conversation.participants[0];
  const isOnline =
    conversation.type === 'group'
      ? onlineUsers.length > 1
      : peer?.presence === 'online';

  return (
    <header className="sticky top-0 z-10 bg-surface-elevated/95 backdrop-blur-md border-b border-brand-umber/40 px-3 sm:px-4 py-2.5 sm:py-3">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        {/* Start Zone: Participant Avatar, Title & Real-Time Presence / Typing Whisper */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          {onBackToMobileList && (
            <button
              type="button"
              onClick={onBackToMobileList}
              aria-label="Back to conversations list"
              className="md:hidden p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          <div
            role={conversation.type === 'group' ? 'button' : undefined}
            tabIndex={conversation.type === 'group' ? 0 : undefined}
            onClick={
              conversation.type === 'group' ? onOpenGroupSettings : undefined
            }
            className={`relative shrink-0 ${
              conversation.type === 'group' ? 'cursor-pointer' : ''
            }`}
          >
            <div
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden p-0.5 ${
                isOnline ? 'ring-2 ring-brand-amber' : 'ring-1 ring-brand-umber/50'
              }`}
            >
              <img
                src={sanitizeMediaUrl(conversation.avatarUrl)}
                alt={conversation.title}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover bg-surface-card"
              />
            </div>
            {isOnline && (
              <span className="absolute bottom-0 end-0 w-3 h-3 rounded-full bg-brand-amber border-2 border-surface-elevated" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-xs sm:text-base font-bold text-text-primary truncate whitespace-nowrap">
                {conversation.title}
              </h2>
            </div>

            {/* Real-Time Status or Animated 3-Dot Typing Indicator */}
            <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
              {typingStatus?.isTyping ? (
                <div
                  aria-live="polite"
                  className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-brand-crimson dark:text-brand-amber truncate"
                >
                  <span className="truncate">
                    {conversation.type === 'group'
                      ? `${typingStatus.userName} is typing`
                      : 'typing'}
                  </span>
                  <span className="inline-flex items-center gap-0.5 pt-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-crimson dark:bg-brand-amber animate-typing-dot-1" />
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-crimson dark:bg-brand-amber animate-typing-dot-2" />
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-crimson dark:bg-brand-amber animate-typing-dot-3" />
                  </span>
                </div>
              ) : conversation.type === 'group' ? (
                <div className="flex items-center gap-1 text-[11px] sm:text-xs text-text-secondary truncate">
                  <Users className="w-3.5 h-3.5 text-brand-mahogany dark:text-brand-amber shrink-0" />
                  <span className="truncate">
                    {conversation.participants.length} members ·{' '}
                    <span className="text-brand-mahogany dark:text-brand-amber font-semibold">
                      {onlineUsers.length} online
                    </span>
                  </span>
                </div>
              ) : isOnline ? (
                <span className="text-[11px] sm:text-xs font-semibold text-brand-mahogany dark:text-brand-amber">
                  Online
                </span>
              ) : (
                <span className="text-[11px] sm:text-xs text-text-muted truncate">
                  {peer?.lastSeenLabel ?? 'Last seen recently'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* End Zone: ConnectionBadge + Group Admin Trigger + Demo Simulation + Search + Telemetry + Drawer */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Live Reverb WebSocket Connection Status Badge */}
          <div className="hidden md:flex">
            <ConnectionBadge
              status={connectionState}
              reconnectAttempt={reconnectAttempt}
              socketId={socketId}
              compact
              onCycleState={onCycleConnectionState}
              onReconnect={onReconnect}
            />
          </div>

          {/* Group Management & Member Administration Trigger */}
          {onOpenGroupSettings && (
            <button
              type="button"
              onClick={onOpenGroupSettings}
              data-testid="open-group-settings-btn"
              aria-label="Manage group and members"
              title="Manage group settings, member roles (Admin / Member), and invite members"
              className="px-2.5 py-1.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white border border-[#3B82F6] text-[11px] font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Group Admin</span>
            </button>
          )}

          {/* Demo Simulation Mode CTA */}
          <button
            type="button"
            onClick={onTriggerDemoIncoming}
            disabled={isSimulatingDemo}
            aria-label="Simulate incoming WebSocket message and typing indicator"
            title="Simulate peer typing whisper & incoming WebSocket message"
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber ${
              isSimulatingDemo
                ? 'bg-brand-mahogany text-brand-amber border border-brand-amber/60'
                : 'bg-brand-mahogany hover:bg-brand-crimson text-[#FDF8F5] border border-brand-amber/40 shadow-xs'
            }`}
          >
            {isSimulatingDemo ? (
              <>
                <Radio className="w-3.5 h-3.5 text-brand-amber animate-spin shrink-0" />
                <span>Receiving WS...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-brand-amber shrink-0" />
                <span className="hidden 2xl:inline">
                  Simulate Peer Reply &amp; Typing
                </span>
                <span className="2xl:hidden">Simulate Reply</span>
              </>
            )}
          </button>

          {/* Search-in-chat button */}
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label="Search messages in this conversation"
            title="Search conversation history"
            className={`p-2 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber ${
              isSearchOpen
                ? 'bg-brand-mahogany text-brand-amber border-brand-amber/50'
                : 'bg-surface-canvas text-text-secondary hover:text-text-primary border-brand-umber/40'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Telemetry HUD quick button */}
          <button
            type="button"
            onClick={onOpenTelemetry}
            aria-label="Open Redis & SQL N+1 Telemetry HUD"
            title="Redis Cache & SQL N+1 Telemetry HUD"
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-surface-canvas hover:bg-surface-hover text-text-secondary hover:text-text-primary border border-brand-umber/40 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Activity className="w-4 h-4 text-brand-amber" />
            <span>N+1 &amp; Redis HUD</span>
          </button>

          {/* Toggle Info Drawer */}
          <button
            type="button"
            onClick={onToggleInfoDrawer}
            aria-label={isInfoDrawerOpen ? 'Close info drawer' : 'Show info drawer'}
            title="Contact info & shared media"
            className={`p-2 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber ${
              isInfoDrawerOpen
                ? 'bg-brand-mahogany text-brand-amber border-brand-amber/50'
                : 'bg-surface-canvas text-text-secondary hover:text-text-primary border-brand-umber/40'
            }`}
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expandable Search-in-Chat Bar */}
      {isSearchOpen && (
        <div className="mt-3 pt-2.5 border-t border-brand-umber/30 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search messages in this thread..."
              aria-label="Search messages in this thread"
              autoFocus
              className="w-full ps-9 pe-8 py-1.5 text-xs rounded-xl bg-surface-canvas text-text-primary placeholder:text-text-muted border border-brand-umber/60 focus:outline-none focus:ring-2 focus:ring-brand-amber"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear search query"
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleSearch}
            className="px-2.5 py-1.5 rounded-lg text-xs text-text-secondary hover:text-text-primary"
          >
            Close
          </button>
        </div>
      )}
    </header>
  );
};
