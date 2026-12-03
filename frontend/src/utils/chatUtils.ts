import type {
  Conversation,
  ConversationFilter,
  Message,
  MessageAttachment,
  MessageReaction,
  MessageStatus,
  ReplyReference,
} from '../types/chat';

export const REACTION_EMOJIS = ['👍', '❤️', '🔥', '🚀', '👏', '✨', '🎉', '💡'] as const;

/**
 * Escapes characters with special meaning in XML/SVG attribute and text contexts.
 */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates that an image or attachment URI uses a safe scheme (`https:`, relative path, safe fragment, or script-free image data URI).
 */
export function isSafeMediaUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return false;
  }
  const url = rawUrl.trim();
  if (!url) {
    return false;
  }
  if (/^#[a-zA-Z0-9_-]{1,64}$/.test(url)) {
    return true;
  }
  if (/^\/(?!\/)[^\s"'<>]+$/.test(url)) {
    return true;
  }
  if (/^https:\/\//i.test(url)) {
    return true;
  }
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url)) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(url)) {
    return true;
  }
  if (/^data:image\/svg\+xml(;utf8)?,/i.test(url)) {
    try {
      const commaIdx = url.indexOf(',');
      const decoded = decodeURIComponent(url.slice(commaIdx + 1));
      if (
        /<\s*(script|foreignObject|iframe|object|embed|meta)\b/i.test(decoded) ||
        /\bon[a-z]+\s*=/i.test(decoded) ||
        /javascript:|vbscript:|data:text\/html/i.test(decoded)
      ) {
        return false;
      }
      return decoded.trimStart().startsWith('<svg');
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Returns a sanitized image URL or an empty string if the URL uses an unsafe scheme.
 */
export function sanitizeMediaUrl(
  rawUrl: string | undefined | null,
  fallback: string = ''
): string {
  return isSafeMediaUrl(rawUrl) ? String(rawUrl).trim() : fallback;
}

/**
 * Formats a Date into 24-hour HH:MM format.
 */
export function formatTimeLabel(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Filters conversations based on active filter pill, rail section, and search query.
 */
export function filterConversations(
  conversations: Conversation[],
  filter: ConversationFilter,
  searchQuery: string,
  onlyArchived: boolean = false
): Conversation[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return conversations
    .filter((conv) => {
      if (onlyArchived) {
        return Boolean(conv.isArchived);
      }
      if (conv.isArchived) {
        return false;
      }
      if (filter === 'unread' && conv.unreadCount <= 0) {
        return false;
      }
      if (filter === 'groups' && conv.type !== 'group') {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const matchesTitle = conv.title.toLowerCase().includes(normalizedQuery);
      const matchesPreview = conv.lastMessagePreview.toLowerCase().includes(normalizedQuery);
      const matchesSubtitle = conv.subtitle.toLowerCase().includes(normalizedQuery);
      return matchesTitle || matchesPreview || matchesSubtitle;
    })
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      return 0;
    });
}

export interface MessageCluster {
  dateLabel: string;
  items: Array<{
    message: Message;
    isFirstInGroup: boolean;
    isLastInGroup: boolean;
  }>;
}

/**
 * Groups messages by their date separator label ('Today', 'Yesterday', etc.)
 * and computes consecutive sender flags for tight editorial spacing.
 */
export function groupMessagesForStream(messages: Message[]): MessageCluster[] {
  const clusters: MessageCluster[] = [];

  for (let i = 0; i < messages.length; i++) {
    const current = messages[i];
    const prev = i > 0 ? messages[i - 1] : undefined;
    const next = i < messages.length - 1 ? messages[i + 1] : undefined;

    const sameDateAsPrev = prev?.dateGroupLabel === current.dateGroupLabel;
    const sameDateAsNext = next?.dateGroupLabel === current.dateGroupLabel;

    const isFirstInGroup = !sameDateAsPrev || prev?.senderId !== current.senderId;
    const isLastInGroup = !sameDateAsNext || next?.senderId !== current.senderId;

    let currentCluster = clusters[clusters.length - 1];
    if (!currentCluster || currentCluster.dateLabel !== current.dateGroupLabel) {
      currentCluster = {
        dateLabel: current.dateGroupLabel,
        items: [],
      };
      clusters.push(currentCluster);
    }

    currentCluster.items.push({
      message: current,
      isFirstInGroup,
      isLastInGroup,
    });
  }

  return clusters;
}

/**
 * Creates an optimistic outgoing message ready for immediate UI insertion.
 */
export function createOptimisticMessage(params: {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  timeLabel: string;
  replyTo?: ReplyReference;
  attachments?: MessageAttachment[];
}): Message {
  return {
    id: params.id,
    tempId: params.id,
    conversationId: params.conversationId,
    senderId: params.senderId,
    content: params.content.trim(),
    createdAtIso: new Date().toISOString(),
    timeLabel: params.timeLabel,
    dateGroupLabel: 'Today',
    status: 'sending',
    replyTo: params.replyTo,
    attachments: params.attachments,
  };
}

/**
 * Updates a specific message's delivery status in a list of messages.
 */
export function updateMessageDeliveryStatus(
  messages: Message[],
  messageId: string,
  nextStatus: MessageStatus
): Message[] {
  return messages.map((msg) =>
    msg.id === messageId || msg.tempId === messageId
      ? { ...msg, status: nextStatus }
      : msg
  );
}

/**
 * Toggles an emoji reaction for the current user on a target message.
 * Increments/adds when not yet reacted by current user; decrements/removes when already reacted.
 */
export function toggleMessageReaction(
  messages: Message[],
  messageId: string,
  emoji: string,
  currentUserName: string = 'You'
): Message[] {
  return messages.map((msg) => {
    if (msg.id !== messageId && msg.tempId !== messageId) {
      return msg;
    }

    const existingReactions: MessageReaction[] = msg.reactions
      ? msg.reactions.map((r) => ({ ...r, users: r.users ? [...r.users] : [] }))
      : [];

    const targetIndex = existingReactions.findIndex((r) => r.emoji === emoji);

    if (targetIndex === -1) {
      existingReactions.push({
        emoji,
        count: 1,
        reactedByMe: true,
        users: [currentUserName],
      });
    } else {
      const current = existingReactions[targetIndex];
      if (current.reactedByMe) {
        const nextCount = current.count - 1;
        if (nextCount <= 0) {
          existingReactions.splice(targetIndex, 1);
        } else {
          existingReactions[targetIndex] = {
            ...current,
            count: nextCount,
            reactedByMe: false,
            users: (current.users ?? []).filter((u) => u !== currentUserName),
          };
        }
      } else {
        existingReactions[targetIndex] = {
          ...current,
          count: current.count + 1,
          reactedByMe: true,
          users: [...(current.users ?? []), currentUserName],
        };
      }
    }

    return {
      ...msg,
      reactions: existingReactions,
    };
  });
}

/**
 * Calculates SQL Query count and latency comparing Laravel Eloquent Eager Loading (`with()`)
 * vs N+1 lazy loading when hydrating a message list with senders, replies, and attachments.
 */
export function calculateSqlTelemetry(params: {
  messageCount: number;
  eagerLoadingEnabled: boolean;
  redisCacheHit: boolean;
}): {
  executedQueries: number;
  nPlusOneEquivalent: number;
  estimatedLatencyMs: number;
  queryExplanation: string;
} {
  const { messageCount, eagerLoadingEnabled, redisCacheHit } = params;
  // In an unoptimized Laravel loop: 1 query for messages + N for sender + N for replyTo + N for attachments
  const nPlusOneEquivalent = 1 + messageCount * 3;

  if (redisCacheHit) {
    return {
      executedQueries: 0,
      nPlusOneEquivalent,
      estimatedLatencyMs: 3,
      queryExplanation: 'Redis Cache HIT (key: chat:conv:messages:v1) — 0 SQL queries executed',
    };
  }

  if (eagerLoadingEnabled) {
    // 1 for messages, 1 WHERE IN users, 1 WHERE IN replies, 1 WHERE IN attachments = 4 queries total
    return {
      executedQueries: 4,
      nPlusOneEquivalent,
      estimatedLatencyMs: 14,
      queryExplanation:
        'Eloquent Eager Loading: Message::with([\'sender\', \'replyTo\', \'attachments\']) -> 4 optimized queries',
    };
  }

  return {
    executedQueries: nPlusOneEquivalent,
    nPlusOneEquivalent,
    estimatedLatencyMs: 45 + messageCount * 6,
    queryExplanation: `N+1 Query Warning: Executed ${nPlusOneEquivalent} separate SQL queries inside serializer loop`,
  };
}
