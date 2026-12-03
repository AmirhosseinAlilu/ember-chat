import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTimeLabel,
  filterConversations,
  groupMessagesForStream,
  createOptimisticMessage,
  updateMessageDeliveryStatus,
  toggleMessageReaction,
  calculateSqlTelemetry,
  escapeXml,
  isSafeMediaUrl,
  sanitizeMediaUrl,
} from './chatUtils';
import type { Conversation, Message } from '../types/chat';

test('formatTimeLabel formats 24-hour HH:MM timestamps accurately', () => {
  const sampleDate = new Date(2026, 10, 4, 9, 5, 0);
  assert.equal(formatTimeLabel(sampleDate), '09:05');
});

test('filterConversations filters by unread, groups, search query, and preserves pinned order', () => {
  const sampleConversations: Conversation[] = [
    {
      id: 'c1',
      type: 'private',
      title: 'Marcus Vance',
      subtitle: 'Staff Backend Architect',
      avatarUrl: '',
      avatarFallback: 'MV',
      participants: [],
      unreadCount: 0,
      isPinned: false,
      lastMessagePreview: 'Reverb configuration updated',
      lastMessageTime: '10:20',
      lastMessageSenderId: 'u2',
      reverbChannel: 'presence-chat.c1',
      hasMoreHistory: true,
    },
    {
      id: 'c2',
      type: 'group',
      title: 'Backend & Laravel Architecture Guild',
      subtitle: '8 active members',
      avatarUrl: '',
      avatarFallback: 'BL',
      participants: [],
      unreadCount: 4,
      isPinned: true,
      lastMessagePreview: 'Redis cache flushed cleanly',
      lastMessageTime: '11:05',
      lastMessageSenderId: 'u3',
      reverbChannel: 'presence-chat.c2',
      hasMoreHistory: true,
    },
  ];

  const all = filterConversations(sampleConversations, 'all', '');
  assert.equal(all.length, 2);
  assert.equal(all[0].id, 'c2', 'Pinned conversation should come first');

  const unread = filterConversations(sampleConversations, 'unread', '');
  assert.equal(unread.length, 1);
  assert.equal(unread[0].id, 'c2');

  const groups = filterConversations(sampleConversations, 'groups', '');
  assert.equal(groups.length, 1);
  assert.equal(groups[0].id, 'c2');

  const searched = filterConversations(sampleConversations, 'all', 'Reverb');
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'c1');
});

test('groupMessagesForStream groups by date and consecutive sender correctly', () => {
  const messages: Message[] = [
    {
      id: 'm1',
      conversationId: 'c1',
      senderId: 'u1',
      content: 'Hey',
      createdAtIso: '2026-11-03T10:00:00Z',
      timeLabel: '10:00',
      dateGroupLabel: 'Yesterday',
      status: 'read',
    },
    {
      id: 'm2',
      conversationId: 'c1',
      senderId: 'u1',
      content: 'How is the build looking?',
      createdAtIso: '2026-11-03T10:01:00Z',
      timeLabel: '10:01',
      dateGroupLabel: 'Yesterday',
      status: 'read',
    },
    {
      id: 'm3',
      conversationId: 'c1',
      senderId: 'u2',
      content: 'All green on staging!',
      createdAtIso: '2026-11-04T08:30:00Z',
      timeLabel: '08:30',
      dateGroupLabel: 'Today',
      status: 'read',
    },
  ];

  const clusters = groupMessagesForStream(messages);
  assert.equal(clusters.length, 2);
  assert.equal(clusters[0].dateLabel, 'Yesterday');
  assert.equal(clusters[0].items.length, 2);
  assert.equal(clusters[0].items[0].isFirstInGroup, true);
  assert.equal(clusters[0].items[0].isLastInGroup, false);
  assert.equal(clusters[0].items[1].isFirstInGroup, false);
  assert.equal(clusters[0].items[1].isLastInGroup, true);
  assert.equal(clusters[1].dateLabel, 'Today');
  assert.equal(clusters[1].items[0].isFirstInGroup, true);
});

test('optimistic message creation and status progression sending -> sent -> read', () => {
  const msg = createOptimisticMessage({
    id: 'temp-101',
    conversationId: 'c1',
    senderId: 'me',
    content: '  Test message  ',
    timeLabel: '12:30',
  });

  assert.equal(msg.status, 'sending');
  assert.equal(msg.content, 'Test message');
  assert.equal(msg.dateGroupLabel, 'Today');

  const afterSent = updateMessageDeliveryStatus([msg], 'temp-101', 'sent');
  assert.equal(afterSent[0].status, 'sent');

  const afterRead = updateMessageDeliveryStatus(afterSent, 'temp-101', 'read');
  assert.equal(afterRead[0].status, 'read');
});

test('toggleMessageReaction adds, increments, and removes emoji reactions with counts', () => {
  const initialMsg: Message = {
    id: 'msg-1',
    conversationId: 'c1',
    senderId: 'u2',
    content: 'Reaction test message',
    createdAtIso: '2026-11-04T10:00:00Z',
    timeLabel: '10:00',
    dateGroupLabel: 'Today',
    status: 'read',
    reactions: [
      { emoji: '🔥', count: 2, reactedByMe: false, users: ['Sarah Jenkins', 'Marcus Vance'] },
    ],
  };

  // 1. Toggle existing '🔥' reaction where reactedByMe is false -> increments to 3 & sets reactedByMe = true
  const step1 = toggleMessageReaction([initialMsg], 'msg-1', '🔥', 'Amirhossein Aliloo');
  assert.equal(step1[0].reactions?.find((r) => r.emoji === '🔥')?.count, 3);
  assert.equal(step1[0].reactions?.find((r) => r.emoji === '🔥')?.reactedByMe, true);

  // 2. Toggle '🔥' again -> decrements back to 2 & sets reactedByMe = false
  const step2 = toggleMessageReaction(step1, 'msg-1', '🔥', 'Amirhossein Aliloo');
  assert.equal(step2[0].reactions?.find((r) => r.emoji === '🔥')?.count, 2);
  assert.equal(step2[0].reactions?.find((r) => r.emoji === '🔥')?.reactedByMe, false);

  // 3. Add a brand new reaction '🚀' -> count 1, reactedByMe = true
  const step3 = toggleMessageReaction(step2, 'msg-1', '🚀', 'Amirhossein Aliloo');
  assert.equal(step3[0].reactions?.find((r) => r.emoji === '🚀')?.count, 1);

  // 4. Toggle '🚀' again -> count drops to 0 so '🚀' is removed cleanly
  const step4 = toggleMessageReaction(step3, 'msg-1', '🚀', 'Amirhossein Aliloo');
  assert.equal(step4[0].reactions?.some((r) => r.emoji === '🚀'), false);
});

test('calculateSqlTelemetry computes Redis cache hits and Eloquent eager loading vs N+1 queries', () => {
  const cached = calculateSqlTelemetry({
    messageCount: 15,
    eagerLoadingEnabled: true,
    redisCacheHit: true,
  });
  assert.equal(cached.executedQueries, 0);
  assert.equal(cached.nPlusOneEquivalent, 46);

  const eager = calculateSqlTelemetry({
    messageCount: 15,
    eagerLoadingEnabled: true,
    redisCacheHit: false,
  });
  assert.equal(eager.executedQueries, 4);

  const nPlusOne = calculateSqlTelemetry({
    messageCount: 15,
    eagerLoadingEnabled: false,
    redisCacheHit: false,
  });
  assert.equal(nPlusOne.executedQueries, 46);
});

test('isSafeMediaUrl & sanitizeMediaUrl block dangerous schemes and SVG scripts', () => {
  assert.equal(isSafeMediaUrl('https://cdn.emberchat.dev/avatar.png'), true);
  assert.equal(isSafeMediaUrl('/api/attachments/42/download'), true);
  assert.equal(isSafeMediaUrl('#diagram-preview'), true);
  assert.equal(
    isSafeMediaUrl('data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3C%2Fsvg%3E'),
    true
  );

  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(
    isSafeMediaUrl('data:image/svg+xml;utf8,<svg onload="alert(1)"><script>alert(1)</script></svg>'),
    false
  );
  assert.equal(sanitizeMediaUrl('javascript:alert(1)'), '');
  assert.equal(escapeXml('<AA&"1\'>'), '&lt;AA&amp;&quot;1&#39;&gt;');
});
