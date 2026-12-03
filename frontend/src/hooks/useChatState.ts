import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AuthUser } from '../types/auth';
import type {
  Conversation,
  ConversationFilter,
  Message,
  MessageAttachment,
  NavRailSection,
  ReplyReference,
  ReverbEchoEventLog,
  TelemetryStats,
  User,
} from '../types/chat';
import {
  CURRENT_USER,
  INITIAL_CONVERSATIONS,
  INITIAL_MESSAGES_BY_CONV,
  MOCK_USERS,
  OLDER_PAGINATED_MESSAGES_BY_CONV,
} from '../data/mockChatData';
import {
  calculateSqlTelemetry,
  createOptimisticMessage,
  filterConversations,
  formatTimeLabel,
  toggleMessageReaction,
  updateMessageDeliveryStatus,
} from '../utils/chatUtils';
import { apiFormUpload, apiJsonRequest, isDemoToken } from '../lib/api';
import { useChatRealtime } from './useChatRealtime';

const EMPTY_FALLBACK_CONVERSATION: Conversation = {
  id: 'empty-workspace',
  type: 'private',
  title: 'EmberChat Workspace',
  subtitle: 'Select or create a conversation to begin',
  avatarUrl: '',
  avatarFallback: 'EC',
  participants: [],
  unreadCount: 0,
  isPinned: false,
  isArchived: false,
  isMuted: false,
  lastMessagePreview: 'No conversations loaded yet',
  lastMessageTime: '',
  lastMessageSenderId: '',
  lastMessageStatus: 'sent',
  reverbChannel: 'presence-chat.empty',
  hasMoreHistory: false,
};

interface CursorPaginatedMessagesPayload {
  data?: Message[];
  links?: { next?: string | null };
  meta?: { next_cursor?: string | null };
}

function extractNextCursor(payload: CursorPaginatedMessagesPayload): string | null {
  if (payload?.meta?.next_cursor) {
    return String(payload.meta.next_cursor);
  }
  const nextUrl = payload?.links?.next;
  if (typeof nextUrl === 'string' && nextUrl.includes('cursor=')) {
    try {
      const parsed = new URL(nextUrl, 'http://localhost');
      return parsed.searchParams.get('cursor');
    } catch {
      return null;
    }
  }
  return null;
}

export interface UseChatStateOptions {
  authenticatedUser?: AuthUser | null;
}

export function useChatState(options?: UseChatStateOptions) {
  const authenticatedUser = options?.authenticatedUser ?? null;
  const isLiveSession = Boolean(
    authenticatedUser && !isDemoToken(authenticatedUser.sanctumToken)
  );

  const activeCurrentUser: User = useMemo(() => {
    if (!isLiveSession || !authenticatedUser) {
      return CURRENT_USER;
    }
    return {
      id: authenticatedUser.id,
      name: authenticatedUser.name,
      username: authenticatedUser.email.split('@')[0] || 'member',
      roleTitle: authenticatedUser.roleTitle,
      avatarUrl: authenticatedUser.avatarUrl,
      avatarColor: authenticatedUser.avatarColor,
      presence: 'online',
      lastSeenLabel: 'Online',
      bio: '',
    };
  }, [isLiveSession, authenticatedUser]);

  const [usersById, setUsersById] = useState<Record<string, User>>(MOCK_USERS);
  const [conversations, setConversations] = useState<Conversation[]>(
    INITIAL_CONVERSATIONS
  );
  const [messagesByConv, setMessagesByConv] = useState<Record<string, Message[]>>(
    INITIAL_MESSAGES_BY_CONV
  );
  const [nextCursorByConv, setNextCursorByConv] = useState<
    Record<string, string | null>
  >({});
  const [activeConversationId, setActiveConversationId] =
    useState<string>('conv-sarah');
  const [activeFilter, setActiveFilter] = useState<ConversationFilter>('all');
  const [activeRailSection, setActiveRailSection] =
    useState<NavRailSection>('chats');

  // Debounced sidebar search
  const [rawSearchQuery, setRawSearchQuery] = useState<string>('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>('');

  // In-chat message search
  const [chatSearchQuery, setChatSearchQuery] = useState<string>('');
  const [isChatSearchOpen, setIsChatSearchOpen] = useState<boolean>(false);

  // Reply state & UI drawers
  const [replyingTo, setReplyingTo] = useState<ReplyReference | null>(null);
  const [isInfoDrawerOpen, setIsInfoDrawerOpen] = useState<boolean>(true);
  const [isTelemetryModalOpen, setIsTelemetryModalOpen] =
    useState<boolean>(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState<boolean>(false);

  // Performance, Redis Cache & SQL N+1 Telemetry state
  const [eagerLoadingEnabled, setEagerLoadingEnabled] = useState<boolean>(true);
  const [redisCacheEnabled, setRedisCacheEnabled] = useState<boolean>(true);
  const [cachedConversationIds, setCachedConversationIds] = useState<
    Record<string, boolean>
  >({
    'conv-sarah': true,
    'conv-architecture-group': true,
  });
  const [cacheHitCount, setCacheHitCount] = useState<number>(14);
  const [cacheMissCount, setCacheMissCount] = useState<number>(2);
  const [eventLogs, setEventLogs] = useState<ReverbEchoEventLog[]>([
    {
      id: 'init-log-1',
      timestamp: '10:40',
      channel: 'sanctum-csrf',
      event: 'GET /sanctum/csrf-cookie',
      direction: 'outbound',
      latencyMs: 9,
      payloadSummary: 'Laravel Sanctum authentication session verified',
    },
    {
      id: 'init-log-2',
      timestamp: '10:41',
      channel: 'redis:chat:conv-sarah',
      event: 'Redis::remember("chat:conv-sarah:v1")',
      direction: 'redis-cache',
      latencyMs: 2,
      payloadSummary: 'Hydrated workspace session state',
    },
  ]);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const appendEventLog = useCallback((log: ReverbEchoEventLog) => {
    setEventLogs((prev) => [log, ...prev.slice(0, 39)]);
  }, []);

  const fetchConversationMessages = useCallback(
    async (convId: string, cursor?: string | null) => {
      const started = performance.now();
      const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
      const res = await apiJsonRequest<CursorPaginatedMessagesPayload>(
        `/api/conversations/${encodeURIComponent(convId)}/messages${query}`
      );
      const elapsed = Math.max(1, Math.round(performance.now() - started));

      if (!res.ok || !Array.isArray(res.data?.data)) {
        return;
      }

      const fetchedMessages = res.data.data;
      const nextCursor = extractNextCursor(res.data);

      setNextCursorByConv((prev) => ({
        ...prev,
        [convId]: nextCursor,
      }));

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId ? { ...c, hasMoreHistory: Boolean(nextCursor) } : c
        )
      );

      setMessagesByConv((prev) => {
        if (cursor) {
          const existing = prev[convId] ?? [];
          const fresh = fetchedMessages.filter(
            (m) => !existing.some((e) => e.id === m.id)
          );
          return { ...prev, [convId]: [...fresh, ...existing] };
        }
        return { ...prev, [convId]: fetchedMessages };
      });

      appendEventLog({
        id: crypto.randomUUID(),
        timestamp: formatTimeLabel(),
        channel: `GET /api/conversations/${convId}/messages`,
        event: cursor ? 'Cursor Pagination Loaded' : '200 OK (Messages Hydrated)',
        direction: 'sql-query',
        latencyMs: elapsed,
        payloadSummary: `Loaded ${fetchedMessages.length} messages from Laravel API`,
      });
    },
    [appendEventLog]
  );

  // Hydrate live conversations & initial message thread when signed in with real Sanctum token
  useEffect(() => {
    if (!isLiveSession || !authenticatedUser) {
      setUsersById(MOCK_USERS);
      setConversations(INITIAL_CONVERSATIONS);
      setMessagesByConv(INITIAL_MESSAGES_BY_CONV);
      setActiveConversationId('conv-sarah');
      return;
    }

    let cancelled = false;
    setConversations([]);
    setMessagesByConv({});
    setUsersById({ [activeCurrentUser.id]: activeCurrentUser });

    const loadWorkspace = async () => {
      const started = performance.now();
      const res = await apiJsonRequest<{ data?: Conversation[] }>(
        '/api/conversations'
      );
      if (cancelled || !res.ok || !Array.isArray(res.data?.data)) {
        return;
      }

      const liveConversations = res.data.data;
      const mergedUsers: Record<string, User> = {
        [activeCurrentUser.id]: activeCurrentUser,
      };
      for (const conv of liveConversations) {
        for (const participant of conv.participants ?? []) {
          mergedUsers[participant.id] = participant;
        }
      }

      setUsersById(mergedUsers);
      setConversations(liveConversations);

      const elapsed = Math.max(1, Math.round(performance.now() - started));
      appendEventLog({
        id: crypto.randomUUID(),
        timestamp: formatTimeLabel(),
        channel: 'GET /api/conversations',
        event: '200 OK (Sanctum Authenticated)',
        direction: 'sql-query',
        latencyMs: elapsed,
        payloadSummary: `Loaded ${liveConversations.length} conversations from MySQL`,
      });

      const firstConvId = liveConversations[0]?.id;
      if (firstConvId) {
        setActiveConversationId(firstConvId);
        await fetchConversationMessages(firstConvId);
        void apiJsonRequest(
          `/api/conversations/${encodeURIComponent(firstConvId)}/read`,
          { method: 'POST' }
        ).catch(() => {});
      }
    };

    void loadWorkspace();

    return () => {
      cancelled = true;
    };
  }, [
    isLiveSession,
    authenticatedUser,
    activeCurrentUser,
    appendEventLog,
    fetchConversationMessages,
  ]);

  // Debounce sidebar search (220ms) and log faceted search query when changed
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(rawSearchQuery);
      if (rawSearchQuery.trim().length > 0) {
        appendEventLog({
          id: crypto.randomUUID(),
          timestamp: formatTimeLabel(),
          channel: 'GET /api/conversations',
          event: `Debounced Search ("${rawSearchQuery.trim()}")`,
          direction: 'sql-query',
          latencyMs: 11,
          payloadSummary: 'Executed 220ms debounced faceted conversation filter query',
        });
      }
    }, 220);

    return () => window.clearTimeout(timer);
  }, [rawSearchQuery, appendEventLog]);

  const activeConversation = useMemo(() => {
    return (
      conversations.find((c) => c.id === activeConversationId) ??
      conversations[0] ??
      EMPTY_FALLBACK_CONVERSATION
    );
  }, [conversations, activeConversationId]);

  const activeMessages = useMemo(() => {
    const list = messagesByConv[activeConversation.id] ?? [];
    if (!chatSearchQuery.trim()) {
      return list;
    }
    const q = chatSearchQuery.trim().toLowerCase();
    return list.filter((m) => m.content.toLowerCase().includes(q));
  }, [messagesByConv, activeConversation.id, chatSearchQuery]);

  const filteredConversations = useMemo(() => {
    const effectiveFilter: ConversationFilter =
      activeRailSection === 'groups' ? 'groups' : activeFilter;
    const onlyArchived = activeRailSection === 'archived';
    return filterConversations(
      conversations,
      effectiveFilter,
      debouncedSearchQuery,
      onlyArchived
    );
  }, [conversations, activeFilter, activeRailSection, debouncedSearchQuery]);

  const totalUnreadCount = useMemo(
    () =>
      conversations.reduce(
        (sum, c) => sum + (c.isArchived ? 0 : c.unreadCount),
        0
      ),
    [conversations]
  );

  // Handle incoming message from WebSocket or Demo Simulation
  const handleIncomingMessage = useCallback(
    (incomingMessage: Message) => {
      setMessagesByConv((prev) => {
        const currentList = prev[incomingMessage.conversationId] ?? [];
        if (currentList.some((m) => m.id === incomingMessage.id)) {
          return prev;
        }
        return {
          ...prev,
          [incomingMessage.conversationId]: [...currentList, incomingMessage],
        };
      });

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== incomingMessage.conversationId) {
            return conv;
          }
          const isCurrentlyOpen = conv.id === activeConversationId;
          const sender = usersById[incomingMessage.senderId];
          const prefix =
            conv.type === 'group' && sender
              ? `${sender.name.split(' ')[0]}: `
              : '';
          return {
            ...conv,
            lastMessagePreview: `${prefix}${incomingMessage.content}`,
            lastMessageTime: incomingMessage.timeLabel,
            lastMessageSenderId: incomingMessage.senderId,
            lastMessageStatus: 'read',
            unreadCount: isCurrentlyOpen ? 0 : conv.unreadCount + 1,
          };
        })
      );
    },
    [activeConversationId, usersById]
  );

  const handleRealtimeMessageRead = useCallback(
    (payload: {
      conversationId: string | number;
      messageId?: string;
      messageIds?: string[];
    }) => {
      const convKey = String(payload.conversationId || activeConversation.id);
      setMessagesByConv((prev) => {
        const list = prev[convKey] ?? [];
        const targetIds = new Set<string>();
        if (payload.messageId) targetIds.add(String(payload.messageId));
        if (Array.isArray(payload.messageIds)) {
          payload.messageIds.forEach((id) => targetIds.add(String(id)));
        }
        const updated =
          targetIds.size > 0
            ? list.map((m) =>
                targetIds.has(m.id) ? { ...m, status: 'read' as const } : m
              )
            : list.map((m) =>
                m.status === 'sent' || m.status === 'sending'
                  ? { ...m, status: 'read' as const }
                  : m
              );
        return { ...prev, [convKey]: updated };
      });
    },
    [activeConversation.id]
  );

  const {
    onlineUsers,
    typingStatus,
    isSimulatingDemo,
    connectionState,
    socketId,
    reconnectAttempt,
    sendTypingWhisper,
    emitTypingWhisper,
    simulateConnectionState,
    triggerReconnect,
    triggerDemoIncomingMessage,
  } = useChatRealtime({
    conversationId: activeConversation.id,
    currentUser: activeCurrentUser,
    participants: activeConversation.participants,
    onMessageReceived: handleIncomingMessage,
    onMessageRead: handleRealtimeMessageRead,
    onEventLogged: appendEventLog,
  });

  /**
   * Selects a conversation, resets unread count, and loads real history in live mode.
   */
  const selectConversation = useCallback(
    (conversationId: string) => {
      setActiveConversationId(conversationId);
      setReplyingTo(null);
      setChatSearchQuery('');
      setIsChatSearchOpen(false);

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
        )
      );

      if (isLiveSession) {
        void fetchConversationMessages(conversationId);
        void apiJsonRequest(
          `/api/conversations/${encodeURIComponent(conversationId)}/read`,
          { method: 'POST' }
        ).catch(() => {});
        return;
      }

      const convMessages = messagesByConv[conversationId] ?? [];
      const isHit =
        redisCacheEnabled && Boolean(cachedConversationIds[conversationId]);

      if (isHit) {
        setCacheHitCount((c) => c + 1);
      } else {
        setCacheMissCount((c) => c + 1);
        if (redisCacheEnabled) {
          setCachedConversationIds((prev) => ({
            ...prev,
            [conversationId]: true,
          }));
        }
      }

      const sqlMetrics = calculateSqlTelemetry({
        messageCount: convMessages.length,
        eagerLoadingEnabled,
        redisCacheHit: isHit,
      });

      appendEventLog({
        id: crypto.randomUUID(),
        timestamp: formatTimeLabel(),
        channel: `GET /api/conversations/${conversationId}/messages`,
        event: isHit
          ? 'Redis Cache HIT'
          : eagerLoadingEnabled
          ? 'SQL Eager Load (4 Queries)'
          : `SQL N+1 Warning (${sqlMetrics.executedQueries} Queries)`,
        direction: isHit ? 'redis-cache' : 'sql-query',
        latencyMs: sqlMetrics.estimatedLatencyMs,
        payloadSummary: sqlMetrics.queryExplanation,
      });
    },
    [
      isLiveSession,
      fetchConversationMessages,
      cachedConversationIds,
      eagerLoadingEnabled,
      messagesByConv,
      redisCacheEnabled,
      appendEventLog,
    ]
  );

  /**
   * Optimistic UI message dispatch + real Laravel API / multipart attachment upload in live mode.
   */
  const sendMessage = useCallback(
    (content: string, attachments?: MessageAttachment[]) => {
      if (!content.trim() && (!attachments || attachments.length === 0)) {
        return;
      }

      const convId = activeConversation.id;
      const tempId = crypto.randomUUID();
      const timeLabel = formatTimeLabel();
      const activeReply = replyingTo ?? undefined;

      const optimisticMessage = createOptimisticMessage({
        id: tempId,
        conversationId: convId,
        senderId: activeCurrentUser.id,
        content: content || (attachments?.[0]?.name ?? 'File attachment'),
        timeLabel,
        replyTo: activeReply,
        attachments,
      });

      setMessagesByConv((prev) => ({
        ...prev,
        [convId]: [...(prev[convId] ?? []), optimisticMessage],
      }));

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === convId
            ? {
                ...conv,
                lastMessagePreview: `You: ${optimisticMessage.content}`,
                lastMessageTime: timeLabel,
                lastMessageSenderId: activeCurrentUser.id,
                lastMessageStatus: 'sending',
              }
            : conv
        )
      );

      setReplyingTo(null);

      if (isLiveSession) {
        const started = performance.now();
        const fileAttachments = (attachments ?? []).filter((a) => a.rawFile);
        const metadataAttachments = (attachments ?? [])
          .filter((a) => !a.rawFile)
          .map(({ rawFile: _ignored, ...rest }) => rest);

        const persistLiveMessage = async () => {
          let res: {
            ok: boolean;
            status: number;
            data: { data?: Message; message?: string };
          };

          if (fileAttachments.length > 0 && fileAttachments[0].rawFile) {
            const formData = new FormData();
            formData.append('file', fileAttachments[0].rawFile);
            formData.append('content', content);
            formData.append('tempId', tempId);
            if (activeReply?.messageId) {
              formData.append('replyToId', activeReply.messageId);
            }
            res = await apiFormUpload<{ data?: Message; message?: string }>(
              `/api/conversations/${encodeURIComponent(convId)}/attachments`,
              formData
            );
          } else {
            res = await apiJsonRequest<{ data?: Message; message?: string }>(
              `/api/conversations/${encodeURIComponent(convId)}/messages`,
              {
                method: 'POST',
                body: JSON.stringify({
                  content,
                  tempId,
                  replyToId: activeReply?.messageId ?? null,
                  attachments:
                    metadataAttachments.length > 0
                      ? metadataAttachments
                      : undefined,
                }),
              }
            );
          }

          const elapsed = Math.max(1, Math.round(performance.now() - started));

          if (!res.ok || !res.data?.data) {
            setMessagesByConv((prev) => ({
              ...prev,
              [convId]: updateMessageDeliveryStatus(
                prev[convId] ?? [],
                tempId,
                'failed'
              ),
            }));
            setConversations((prev) =>
              prev.map((conv) =>
                conv.id === convId &&
                conv.lastMessageSenderId === activeCurrentUser.id
                  ? { ...conv, lastMessageStatus: 'failed' }
                  : conv
              )
            );
            appendEventLog({
              id: crypto.randomUUID(),
              timestamp: formatTimeLabel(),
              channel: `POST /api/conversations/${convId}/messages`,
              event: `HTTP ${res.status} (Rejected)`,
              direction: 'inbound',
              latencyMs: elapsed,
              payloadSummary:
                res.data?.message || 'Message rejected by server validation or policy',
            });
            return;
          }

          const persistedMsg = res.data.data;
          setMessagesByConv((prev) => ({
            ...prev,
            [convId]: (prev[convId] ?? []).map((m) =>
              m.id === tempId || m.tempId === tempId ? persistedMsg : m
            ),
          }));
          setConversations((prev) =>
            prev.map((conv) =>
              conv.id === convId &&
              conv.lastMessageSenderId === activeCurrentUser.id
                ? {
                    ...conv,
                    lastMessageStatus: persistedMsg.status,
                    lastMessageTime: persistedMsg.timeLabel,
                  }
                : conv
            )
          );
          appendEventLog({
            id: crypto.randomUUID(),
            timestamp: formatTimeLabel(),
            channel: `POST /api/conversations/${convId}/messages`,
            event: '201 Created (Persisted)',
            direction: 'inbound',
            latencyMs: elapsed,
            payloadSummary: `Persisted message #${persistedMsg.id} via Sanctum API`,
          });
        };

        void persistLiveMessage();
        return;
      }

      // Offline preview simulation
      appendEventLog({
        id: crypto.randomUUID(),
        timestamp: timeLabel,
        channel: `POST /api/conversations/${convId}/messages`,
        event: `Optimistic UI (tempId: ${tempId.slice(0, 8)})`,
        direction: 'outbound',
        latencyMs: 1,
        payloadSummary: 'Inserted message optimistically in UI with status "sending"',
      });

      const sentTimer = window.setTimeout(() => {
        setMessagesByConv((prev) => ({
          ...prev,
          [convId]: updateMessageDeliveryStatus(
            prev[convId] ?? [],
            tempId,
            'sent'
          ),
        }));
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === convId &&
            conv.lastMessageSenderId === activeCurrentUser.id
              ? { ...conv, lastMessageStatus: 'sent' }
              : conv
          )
        );
      }, 600);

      const readTimer = window.setTimeout(() => {
        setMessagesByConv((prev) => ({
          ...prev,
          [convId]: updateMessageDeliveryStatus(
            prev[convId] ?? [],
            tempId,
            'read'
          ),
        }));
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === convId &&
            conv.lastMessageSenderId === activeCurrentUser.id
              ? { ...conv, lastMessageStatus: 'read' }
              : conv
          )
        );
      }, 1500);

      timersRef.current.push(sentTimer, readTimer);
    },
    [
      activeConversation.id,
      activeCurrentUser.id,
      isLiveSession,
      replyingTo,
      appendEventLog,
    ]
  );

  /**
   * Cursor Pagination: Loads older message batch via API cursor in live mode.
   */
  const loadOlderMessages = useCallback(() => {
    const convId = activeConversation.id;
    if (!activeConversation.hasMoreHistory || isLoadingOlder) {
      return;
    }

    setIsLoadingOlder(true);

    if (isLiveSession) {
      const cursor = nextCursorByConv[convId];
      void fetchConversationMessages(convId, cursor).finally(() => {
        setIsLoadingOlder(false);
      });
      return;
    }

    const timer = window.setTimeout(() => {
      const olderBatch = OLDER_PAGINATED_MESSAGES_BY_CONV[convId] ?? [];
      setMessagesByConv((prev) => {
        const existing = prev[convId] ?? [];
        const newItems = olderBatch.filter(
          (oldMsg) => !existing.some((m) => m.id === oldMsg.id)
        );
        return {
          ...prev,
          [convId]: [...newItems, ...existing],
        };
      });

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === convId ? { ...conv, hasMoreHistory: false } : conv
        )
      );

      setIsLoadingOlder(false);

      appendEventLog({
        id: crypto.randomUUID(),
        timestamp: formatTimeLabel(),
        channel: `GET /api/conversations/${convId}/messages?cursor=eyJpZCI6MTJ9`,
        event: 'Cursor Pagination Loaded',
        direction: 'sql-query',
        latencyMs: 16,
        payloadSummary: `Fetched ${olderBatch.length} older messages using Laravel cursorPaginate()`,
      });
    }, 550);

    timersRef.current.push(timer);
  }, [
    activeConversation.id,
    activeConversation.hasMoreHistory,
    isLoadingOlder,
    isLiveSession,
    nextCursorByConv,
    fetchConversationMessages,
    appendEventLog,
  ]);

  const togglePinConversation = useCallback(
    (conversationId: string) => {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId
            ? { ...conv, isPinned: !conv.isPinned }
            : conv
        )
      );

      if (isLiveSession) {
        void apiJsonRequest<{ isPinned?: boolean }>(
          `/api/conversations/${encodeURIComponent(conversationId)}/pin`,
          { method: 'PATCH' }
        ).then((res) => {
          if (!res.ok) {
            setConversations((prev) =>
              prev.map((conv) =>
                conv.id === conversationId
                  ? { ...conv, isPinned: !conv.isPinned }
                  : conv
              )
            );
          }
        });
      }
    },
    [isLiveSession]
  );

  const toggleArchiveConversation = useCallback(
    (conversationId: string) => {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId
            ? { ...conv, isArchived: !conv.isArchived }
            : conv
        )
      );

      if (isLiveSession) {
        void apiJsonRequest<{ isArchived?: boolean }>(
          `/api/conversations/${encodeURIComponent(conversationId)}/archive`,
          { method: 'PATCH' }
        ).then((res) => {
          if (!res.ok) {
            setConversations((prev) =>
              prev.map((conv) =>
                conv.id === conversationId
                  ? { ...conv, isArchived: !conv.isArchived }
                  : conv
              )
            );
          }
        });
      }
    },
    [isLiveSession]
  );

  /**
   * Optimistically toggles an emoji reaction on a message (`POST /api/messages/{id}/reactions`).
   */
  const toggleReaction = useCallback(
    (messageId: string, emoji: string) => {
      const convId = activeConversation.id;
      setMessagesByConv((prev) => ({
        ...prev,
        [convId]: toggleMessageReaction(
          prev[convId] ?? [],
          messageId,
          emoji,
          'You'
        ),
      }));

      if (isLiveSession) {
        void apiJsonRequest<{ data?: Message }>(
          `/api/messages/${encodeURIComponent(messageId)}/reactions`,
          {
            method: 'POST',
            body: JSON.stringify({ emoji }),
          }
        ).then((res) => {
          if (res.ok && res.data?.data) {
            const updatedMsg = res.data.data;
            setMessagesByConv((prev) => ({
              ...prev,
              [convId]: (prev[convId] ?? []).map((m) =>
                m.id === messageId ? updatedMsg : m
              ),
            }));
          } else if (!res.ok) {
            setMessagesByConv((prev) => ({
              ...prev,
              [convId]: toggleMessageReaction(
                prev[convId] ?? [],
                messageId,
                emoji,
                'You'
              ),
            }));
          }
        });
      }

      appendEventLog({
        id: crypto.randomUUID(),
        timestamp: formatTimeLabel(),
        channel: `POST /api/messages/${messageId}/reactions`,
        event: `Reaction Toggled (${emoji})`,
        direction: 'outbound',
        latencyMs: 6,
        payloadSummary: `Toggled emoji reaction (${emoji})`,
      });
    },
    [activeConversation.id, isLiveSession, appendEventLog]
  );

  const syncConversationGroup = useCallback(
    (groupId: string, updater: (conv: Conversation) => Conversation) => {
      setConversations((prev) =>
        prev.map((conv) => (conv.id === groupId ? updater(conv) : conv))
      );
    },
    []
  );

  const removeConversationGroup = useCallback(
    (groupId: string) => {
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== groupId);
        if (activeConversationId === groupId && remaining.length > 0) {
          setActiveConversationId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeConversationId]
  );

  const invalidateRedisCache = useCallback(() => {
    setCachedConversationIds({});
    appendEventLog({
      id: crypto.randomUUID(),
      timestamp: formatTimeLabel(),
      channel: 'redis-cli FLUSH TAG chat:messages',
      event: 'Cache::tags(["chat"])->flush()',
      direction: 'redis-cache',
      latencyMs: 3,
      payloadSummary: 'Flushed all conversation Redis cache keys manually',
    });
  }, [appendEventLog]);

  const currentTelemetryStats: TelemetryStats = useMemo(() => {
    const msgCount = (messagesByConv[activeConversation.id] ?? []).length;
    const isHit =
      redisCacheEnabled && Boolean(cachedConversationIds[activeConversation.id]);
    const calc = calculateSqlTelemetry({
      messageCount: msgCount,
      eagerLoadingEnabled,
      redisCacheHit: isHit,
    });

    return {
      eagerLoadingEnabled,
      redisCacheEnabled,
      cacheHitCount,
      cacheMissCount,
      lastQueryCount: calc.executedQueries,
      estimatedNPlusOneQueries: calc.nPlusOneEquivalent,
      lastResponseLatencyMs: calc.estimatedLatencyMs,
      wsConnected: connectionState === 'connected',
      reverbSocketId: socketId,
    };
  }, [
    activeConversation.id,
    cachedConversationIds,
    cacheHitCount,
    cacheMissCount,
    connectionState,
    eagerLoadingEnabled,
    messagesByConv,
    redisCacheEnabled,
    socketId,
  ]);

  return {
    isLiveSession,
    currentUser: activeCurrentUser,
    usersById,
    conversations: filteredConversations,
    allConversations: conversations,
    activeConversation,
    activeMessages,
    activeFilter,
    setActiveFilter,
    activeRailSection,
    setActiveRailSection,
    rawSearchQuery,
    setRawSearchQuery,
    chatSearchQuery,
    setChatSearchQuery,
    isChatSearchOpen,
    setIsChatSearchOpen,
    replyingTo,
    setReplyingTo,
    isInfoDrawerOpen,
    setIsInfoDrawerOpen,
    isTelemetryModalOpen,
    setIsTelemetryModalOpen,
    isLoadingOlder,
    loadOlderMessages,
    selectConversation,
    sendMessage,
    toggleReaction,
    togglePinConversation,
    toggleArchiveConversation,
    syncConversationGroup,
    removeConversationGroup,
    totalUnreadCount,
    // Real-time & Demo Simulation
    onlineUsers,
    typingStatus,
    isSimulatingDemo,
    connectionState,
    socketId,
    reconnectAttempt,
    sendTypingWhisper,
    emitTypingWhisper,
    simulateConnectionState,
    triggerReconnect,
    triggerDemoIncomingMessage,
    // Performance & Telemetry HUD
    telemetryStats: currentTelemetryStats,
    eventLogs,
    setEagerLoadingEnabled,
    setRedisCacheEnabled,
    invalidateRedisCache,
  };
}
