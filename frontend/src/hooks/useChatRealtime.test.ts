import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REVERB_CREDENTIALS,
  createSanctumEchoAuthorizer,
  getSanctumBearerToken,
  getSanctumXsrfCookie,
  resolveEchoEnvConfig,
  setSanctumBearerToken,
} from '../lib/echo';
import {
  applyMessageReadReceipt,
  applyPresenceHere,
  applyPresenceJoining,
  applyPresenceLeaving,
  shouldAcceptIncomingMessage,
} from './useChatRealtime';
import type { Message, User } from '../types/chat';

const sampleUserA: User = {
  id: 'u-1',
  name: 'Sarah Jenkins',
  username: 'sarah',
  roleTitle: 'Lead Product Designer',
  avatarUrl: '',
  avatarColor: '#3B82F6',
  presence: 'online',
  lastSeenLabel: 'Online',
  bio: '',
};

const sampleUserB: User = {
  id: 'u-2',
  name: 'Marcus Vance',
  username: 'marcus',
  roleTitle: 'Staff Backend Architect',
  avatarUrl: '',
  avatarColor: '#10B981',
  presence: 'offline',
  lastSeenLabel: '10m ago',
  bio: '',
};

test('resolveEchoEnvConfig defaults wsPort to 8080 and authEndpoint to /api/broadcasting/auth', () => {
  const cfg = resolveEchoEnvConfig({
    appKey: 'reverb-test-key',
    wsHost: 'reverb.emberchat.dev',
  });
  assert.equal(cfg.appKey, 'reverb-test-key');
  assert.equal(cfg.wsHost, 'reverb.emberchat.dev');
  assert.equal(cfg.wsPort, 8080);
  assert.equal(cfg.forceTLS, false);
  assert.equal(cfg.authEndpoint, '/api/broadcasting/auth');
});

test('getSanctumXsrfCookie decodes XSRF-TOKEN from cookie header string', () => {
  const cookieHeader = 'laravel_session=abc123; XSRF-TOKEN=eyJpdiI6InRlc3QifQ%3D%3D; theme=dark';
  assert.equal(getSanctumXsrfCookie(cookieHeader), 'eyJpdiI6InRlc3QifQ==');
  assert.equal(getSanctumXsrfCookie('other_cookie=1'), null);
});

test('createSanctumEchoAuthorizer posts socket_id and channel_name with Bearer and X-XSRF-TOKEN headers', async () => {
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  const mockFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        auth: 'reverb-key:signed-hmac',
        channel_data: '{"user_id":"me"}',
      }),
    } as Response;
  };

  const authorizer = createSanctumEchoAuthorizer({
    authEndpoint: 'https://api.emberchat.dev/api/broadcasting/auth',
    getToken: () => '99|sanctum_secret_token',
    getXsrfToken: () => 'xsrf_token_value',
    fetchImpl: mockFetch,
  });

  const channelAuth = authorizer({ name: 'presence-chat.42' });

  const result = await new Promise<{
    error: Error | null;
    data: { auth: string; channel_data?: string } | null;
  }>((resolve) => {
    channelAuth.authorize('849201.3948102', (error, data) => {
      resolve({ error, data });
    });
  });

  assert.equal(result.error, null);
  assert.equal(result.data?.auth, 'reverb-key:signed-hmac');
  assert.equal(capturedUrl, 'https://api.emberchat.dev/api/broadcasting/auth');
  assert.equal(capturedInit?.method, 'POST');
  assert.equal(capturedInit?.credentials, 'include');

  const headers = capturedInit?.headers as Record<string, string>;
  assert.equal(headers.Authorization, 'Bearer 99|sanctum_secret_token');
  assert.equal(headers['X-XSRF-TOKEN'], 'xsrf_token_value');

  const body = JSON.parse(String(capturedInit?.body));
  assert.deepEqual(body, {
    socket_id: '849201.3948102',
    channel_name: 'presence-chat.42',
  });
});

test('Presence channel reducers (.here, .joining, .leaving) manage online users accurately', () => {
  const initial = applyPresenceHere([sampleUserA, sampleUserA]);
  assert.equal(initial.length, 1);
  assert.equal(initial[0].presence, 'online');

  const afterJoin = applyPresenceJoining(initial, sampleUserB);
  assert.equal(afterJoin.length, 2);
  assert.equal(afterJoin[1].id, 'u-2');
  assert.equal(afterJoin[1].presence, 'online');

  const afterDuplicateJoin = applyPresenceJoining(afterJoin, sampleUserB);
  assert.equal(afterDuplicateJoin.length, 2);

  const afterLeave = applyPresenceLeaving(afterJoin, sampleUserA);
  assert.equal(afterLeave.length, 1);
  assert.equal(afterLeave[0].id, 'u-2');
});

test('shouldAcceptIncomingMessage ignores current user messages and duplicate IDs', () => {
  const existing: Message[] = [
    {
      id: 'msg-100',
      tempId: 'temp-abc',
      conversationId: 'conv-1',
      senderId: 'u-1',
      content: 'Hello',
      createdAtIso: '2026-11-05T08:00:00Z',
      timeLabel: '10:00',
      dateGroupLabel: 'Today',
      status: 'read',
    },
  ];

  // Message sent by currentUser ('me') -> ignored
  assert.equal(
    shouldAcceptIncomingMessage(
      existing,
      {
        ...existing[0],
        id: 'msg-101',
        senderId: 'me',
      },
      'me'
    ),
    false
  );

  // Duplicate message ID -> ignored
  assert.equal(
    shouldAcceptIncomingMessage(existing, existing[0], 'me'),
    false
  );

  // Fresh message from another participant -> accepted
  assert.equal(
    shouldAcceptIncomingMessage(
      existing,
      {
        ...existing[0],
        id: 'msg-102',
        tempId: undefined,
        senderId: 'u-2',
      },
      'me'
    ),
    true
  );
});

test('applyMessageReadReceipt updates target or pending messages to read (#10B981)', () => {
  const messages: Message[] = [
    {
      id: 'm-1',
      conversationId: 'conv-sarah',
      senderId: 'me',
      content: 'First message',
      createdAtIso: '2026-11-05T08:00:00Z',
      timeLabel: '10:00',
      dateGroupLabel: 'Today',
      status: 'sent',
    },
    {
      id: 'm-2',
      conversationId: 'conv-sarah',
      senderId: 'me',
      content: 'Second message',
      createdAtIso: '2026-11-05T08:01:00Z',
      timeLabel: '10:01',
      dateGroupLabel: 'Today',
      status: 'sending',
    },
  ];

  const singleUpdated = applyMessageReadReceipt(messages, {
    conversationId: 'conv-sarah',
    messageId: 'm-1',
    readerId: 'u-sarah',
  });
  assert.equal(singleUpdated[0].status, 'read');
  assert.equal(singleUpdated[1].status, 'sending');

  const allUpdated = applyMessageReadReceipt(messages, {
    conversationId: 'conv-sarah',
    readerId: 'u-sarah',
  });
  assert.equal(allUpdated[0].status, 'read');
  assert.equal(allUpdated[1].status, 'read');
});

test('DEFAULT_REVERB_CREDENTIALS does not bundle server appSecret and bearer token stays in memory', () => {
  assert.equal('appSecret' in DEFAULT_REVERB_CREDENTIALS, false);
  setSanctumBearerToken('10|in_memory_only');
  assert.equal(getSanctumBearerToken(), '10|in_memory_only');
  setSanctumBearerToken(null);
  assert.equal(getSanctumBearerToken(), null);
});
