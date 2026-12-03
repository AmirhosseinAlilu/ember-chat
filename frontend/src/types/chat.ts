export type PresenceStatus = 'online' | 'offline' | 'away' | 'busy';

export type MessageStatus = 'sending' | 'sent' | 'read' | 'failed';

export type ConversationType = 'private' | 'group';

export type ConversationFilter = 'all' | 'unread' | 'groups';

export type NavRailSection = 'chats' | 'groups' | 'archived' | 'telemetry';

export interface User {
  id: string;
  name: string;
  username: string;
  roleTitle: string;
  avatarUrl: string;
  avatarColor: string;
  presence: PresenceStatus;
  lastSeenLabel: string;
  bio: string;
  department?: string;
}

export interface MessageAttachment {
  id: string;
  type: 'image' | 'file' | 'code' | 'audio';
  name: string;
  sizeLabel: string;
  url: string;
  mimeType: string;
  previewSvgDataUri?: string;
  codeSnippet?: string;
  durationLabel?: string;
  rawFile?: File;
}

export interface ReplyReference {
  messageId: string;
  senderId: string;
  senderName: string;
  excerpt: string;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
  users?: string[];
}

export interface Message {
  id: string;
  tempId?: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAtIso: string;
  timeLabel: string;
  dateGroupLabel: string; // e.g., 'Today', 'Yesterday', 'Nov 14, 2026'
  status: MessageStatus;
  attachments?: MessageAttachment[];
  replyTo?: ReplyReference;
  reactions?: MessageReaction[];
}

export interface Conversation {
  id: string;
  type: ConversationType;
  title: string;
  subtitle: string;
  avatarUrl: string;
  avatarFallback: string;
  participants: User[];
  unreadCount: number;
  isPinned: boolean;
  isArchived?: boolean;
  isMuted?: boolean;
  lastMessagePreview: string;
  lastMessageTime: string;
  lastMessageSenderId: string;
  lastMessageStatus?: MessageStatus;
  reverbChannel: string; // e.g. 'presence-chat.conv-1'
  hasMoreHistory: boolean;
}

export interface TypingEvent {
  conversationId: string;
  userId: string;
  userName: string;
  isTyping: boolean;
  timestamp: number;
}

export interface ReverbEchoEventLog {
  id: string;
  timestamp: string;
  channel: string;
  event: string;
  direction: 'inbound' | 'outbound' | 'whisper' | 'redis-cache' | 'sql-query';
  latencyMs: number;
  payloadSummary: string;
}

export interface TelemetryStats {
  eagerLoadingEnabled: boolean;
  redisCacheEnabled: boolean;
  cacheHitCount: number;
  cacheMissCount: number;
  lastQueryCount: number;
  estimatedNPlusOneQueries: number;
  lastResponseLatencyMs: number;
  wsConnected: boolean;
  reverbSocketId: string;
}
