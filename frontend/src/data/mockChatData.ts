import type { Conversation, Message, User } from '../types/chat';

/**
 * Generates crisp, high-contrast Cyber-Glass SVG Data-URIs for avatars and attachments
 * so images load instantaneously offline/in-sandbox with zero broken links.
 */
function createAvatarSvgDataUri(initials: string, bgStart: string, bgEnd: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgStart}" />
        <stop offset="100%" stop-color="${bgEnd}" />
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(#g)" />
    <circle cx="95" cy="25" r="36" fill="${accent}" fill-opacity="0.18" />
    <circle cx="20" cy="100" r="28" fill="${accent}" fill-opacity="0.14" />
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#F8FAFC" font-family="Inter, sans-serif" font-weight="700" font-size="40">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createArchitectureDiagramSvg(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320" width="640" height="320">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0F1117" />
        <stop offset="55%" stop-color="#1A1D24" />
        <stop offset="100%" stop-color="#312E81" />
      </linearGradient>
    </defs>
    <rect width="640" height="320" rx="16" fill="url(#bg)" />
    <g stroke="#272A35" stroke-opacity="0.65" stroke-width="1">
      <line x1="0" y1="64" x2="640" y2="64" />
      <line x1="0" y1="128" x2="640" y2="128" />
      <line x1="0" y1="192" x2="640" y2="192" />
      <line x1="0" y1="256" x2="640" y2="256" />
      <line x1="128" y1="0" x2="128" y2="320" />
      <line x1="256" y1="0" x2="256" y2="320" />
      <line x1="384" y1="0" x2="384" y2="320" />
      <line x1="512" y1="0" x2="512" y2="320" />
    </g>
    <!-- Nodes -->
    <rect x="44" y="110" width="140" height="96" rx="12" fill="#1A1D24" stroke="#10B981" stroke-width="2" />
    <text x="114" y="148" text-anchor="middle" fill="#10B981" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">React 19 + Echo</text>
    <text x="114" y="172" text-anchor="middle" fill="#94A3B8" font-family="JetBrains Mono, monospace" font-size="11">Optimistic UI State</text>

    <path d="M184 158 L250 158" stroke="#10B981" stroke-width="2.5" stroke-dasharray="5 4" />
    <circle cx="217" cy="158" r="5" fill="#6366F1" />

    <rect x="250" y="96" width="150" height="124" rx="14" fill="#6366F1" stroke="#8B5CF6" stroke-width="2" />
    <text x="325" y="138" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">Laravel Reverb</text>
    <text x="325" y="162" text-anchor="middle" fill="#E0E7FF" font-family="JetBrains Mono, monospace" font-size="11">WebSockets :8080</text>
    <text x="325" y="186" text-anchor="middle" fill="#C7D2FE" font-family="JetBrains Mono, monospace" font-size="10">Presence &amp; Whisper</text>

    <path d="M400 135 L466 105" stroke="#8B5CF6" stroke-width="2" />
    <path d="M400 180 L466 210" stroke="#10B981" stroke-width="2" />

    <rect x="466" y="64" width="134" height="74" rx="10" fill="#1A1D24" stroke="#8B5CF6" stroke-width="1.8" />
    <text x="533" y="98" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600">Redis 7 Pub/Sub</text>
    <text x="533" y="118" text-anchor="middle" fill="#10B981" font-family="JetBrains Mono, monospace" font-size="10">0.8ms Cache Hit</text>

    <rect x="466" y="176" width="134" height="74" rx="10" fill="#1A1D24" stroke="#272A35" stroke-width="1.8" />
    <text x="533" y="210" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600">MySQL 8 / SQL</text>
    <text x="533" y="230" text-anchor="middle" fill="#94A3B8" font-family="JetBrains Mono, monospace" font-size="10">Eager Loaded (4q)</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createDesignSystemPreviewSvg(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300" width="600" height="300">
    <rect width="600" height="300" rx="16" fill="#0F1117" />
    <rect x="28" y="28" width="124" height="244" rx="12" fill="#1A1D24" stroke="#272A35" stroke-width="2" />
    <text x="90" y="230" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">#1A1D24</text>
    <text x="90" y="250" text-anchor="middle" fill="#94A3B8" font-family="JetBrains Mono, monospace" font-size="10">App Surface</text>

    <rect x="168" y="28" width="124" height="244" rx="12" fill="#6366F1" />
    <text x="230" y="230" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">#6366F1</text>
    <text x="230" y="250" text-anchor="middle" fill="#E0E7FF" font-family="JetBrains Mono, monospace" font-size="10">Brand Indigo</text>

    <rect x="308" y="28" width="124" height="244" rx="12" fill="#8B5CF6" />
    <text x="370" y="230" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">#8B5CF6</text>
    <text x="370" y="250" text-anchor="middle" fill="#EDE9FE" font-family="JetBrains Mono, monospace" font-size="10">Brand Violet</text>

    <rect x="448" y="28" width="124" height="244" rx="12" fill="#10B981" />
    <text x="510" y="230" text-anchor="middle" fill="#0F1117" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">#10B981</text>
    <text x="510" y="250" text-anchor="middle" fill="#064E3B" font-family="JetBrains Mono, monospace" font-size="10">Accent Emerald</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const CURRENT_USER: User = {
  id: 'me',
  name: 'Amirhossein Aliloo',
  username: 'amir_arch',
  roleTitle: 'Principal Frontend & Realtime Systems Architect',
  avatarUrl: createAvatarSvgDataUri('AA', '#6366F1', '#8B5CF6', '#10B981'),
  avatarColor: '#6366F1',
  presence: 'online',
  lastSeenLabel: 'Online',
  bio: 'Designing high-throughput React 19, TypeScript & Laravel Reverb platforms with Optimistic UI and distributed caching.',
  department: 'Platform Core Team',
};

export const MOCK_USERS: Record<string, User> = {
  me: CURRENT_USER,
  'u-sarah': {
    id: 'u-sarah',
    name: 'Sarah Jenkins',
    username: 'sarah_jenkins',
    roleTitle: 'Lead Product Designer',
    avatarUrl: createAvatarSvgDataUri('SJ', '#8B5CF6', '#6366F1', '#10B981'),
    avatarColor: '#8B5CF6',
    presence: 'online',
    lastSeenLabel: 'Online',
    bio: 'Leading the Cyber-Glass / Electric Indigo design system and WCAG AAA accessibility across web & mobile.',
    department: 'Design Systems & UX',
  },
  'u-marcus': {
    id: 'u-marcus',
    name: 'Marcus Vance',
    username: 'marcus_backend',
    roleTitle: 'Staff Backend & Laravel Architect',
    avatarUrl: createAvatarSvgDataUri('MV', '#312E81', '#6366F1', '#10B981'),
    avatarColor: '#6366F1',
    presence: 'online',
    lastSeenLabel: 'Online',
    bio: 'Architecting Laravel Reverb WebSocket clusters, Horizon queues, and high-concurrency Redis pub/sub pipelines.',
    department: 'Infrastructure & Core API',
  },
  'u-elena': {
    id: 'u-elena',
    name: 'Elena Rostova',
    username: 'elena_sre',
    roleTitle: 'Senior DevOps & SRE Engineer',
    avatarUrl: createAvatarSvgDataUri('ER', '#047857', '#10B981', '#6366F1'),
    avatarColor: '#10B981',
    presence: 'away',
    lastSeenLabel: 'Last seen 15m ago',
    bio: 'Scaling Kubernetes clusters, WebSocket load balancing, and maintaining sub-20ms API latency.',
    department: 'Cloud Operations & SRE',
  },
  'u-david': {
    id: 'u-david',
    name: 'David Park',
    username: 'david_pm',
    roleTitle: 'Principal Product Manager',
    avatarUrl: createAvatarSvgDataUri('DP', '#1E293B', '#475569', '#8B5CF6'),
    avatarColor: '#94A3B8',
    presence: 'offline',
    lastSeenLabel: 'Last seen 2h ago',
    bio: 'Driving the enterprise collaboration roadmap and real-time messaging experience metrics.',
    department: 'Product Management',
  },
};

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-sarah',
    type: 'private',
    title: 'Sarah Jenkins',
    subtitle: 'Lead Product Designer · Cyber-Glass System',
    avatarUrl: MOCK_USERS['u-sarah'].avatarUrl,
    avatarFallback: 'SJ',
    participants: [CURRENT_USER, MOCK_USERS['u-sarah']],
    unreadCount: 0,
    isPinned: true,
    isArchived: false,
    isMuted: false,
    lastMessagePreview: 'The Electric Indigo (#6366F1) palette and Emerald (#10B981) read receipts look super crisp—ready for demo!',
    lastMessageTime: '10:42',
    lastMessageSenderId: 'u-sarah',
    lastMessageStatus: 'read',
    reverbChannel: 'presence-chat.conv-sarah',
    hasMoreHistory: true,
  },
  {
    id: 'conv-architecture-group',
    type: 'group',
    title: 'Laravel Reverb & Infrastructure Guild',
    subtitle: '4 members · 3 online',
    avatarUrl: createAvatarSvgDataUri('LR', '#6366F1', '#8B5CF6', '#10B981'),
    avatarFallback: 'LR',
    participants: [
      CURRENT_USER,
      MOCK_USERS['u-marcus'],
      MOCK_USERS['u-sarah'],
      MOCK_USERS['u-elena'],
    ],
    unreadCount: 3,
    isPinned: true,
    isArchived: false,
    isMuted: false,
    lastMessagePreview: 'Marcus: Final Eager Loading benchmark across 100k message rows clocked in under 14ms.',
    lastMessageTime: '11:15',
    lastMessageSenderId: 'u-marcus',
    lastMessageStatus: 'read',
    reverbChannel: 'presence-chat.conv-architecture-group',
    hasMoreHistory: true,
  },
  {
    id: 'conv-marcus',
    type: 'private',
    title: 'Marcus Vance',
    subtitle: 'Staff Backend & Laravel Architect',
    avatarUrl: MOCK_USERS['u-marcus'].avatarUrl,
    avatarFallback: 'MV',
    participants: [CURRENT_USER, MOCK_USERS['u-marcus']],
    unreadCount: 1,
    isPinned: false,
    isArchived: false,
    isMuted: false,
    lastMessagePreview: 'MessageSent WebSocket payload now includes tempId matching the frontend hook contract.',
    lastMessageTime: '09:50',
    lastMessageSenderId: 'u-marcus',
    lastMessageStatus: 'sent',
    reverbChannel: 'presence-chat.conv-marcus',
    hasMoreHistory: true,
  },
  {
    id: 'conv-design-guild',
    type: 'group',
    title: 'UI/UX & Frontend Performance Guild',
    subtitle: '5 members · 3 online',
    avatarUrl: createAvatarSvgDataUri('UI', '#8B5CF6', '#10B981', '#6366F1'),
    avatarFallback: 'UI',
    participants: [
      CURRENT_USER,
      MOCK_USERS['u-sarah'],
      MOCK_USERS['u-david'],
      MOCK_USERS['u-elena'],
      MOCK_USERS['u-marcus'],
    ],
    unreadCount: 0,
    isPinned: false,
    isArchived: false,
    isMuted: false,
    lastMessagePreview: 'You: Typing Whisper indicator animation shipped with zero layout shift.',
    lastMessageTime: 'Yesterday',
    lastMessageSenderId: 'me',
    lastMessageStatus: 'read',
    reverbChannel: 'presence-chat.conv-design-guild',
    hasMoreHistory: false,
  },
  {
    id: 'conv-elena',
    type: 'private',
    title: 'Elena Rostova',
    subtitle: 'Senior DevOps & SRE Engineer',
    avatarUrl: MOCK_USERS['u-elena'].avatarUrl,
    avatarFallback: 'ER',
    participants: [CURRENT_USER, MOCK_USERS['u-elena']],
    unreadCount: 0,
    isPinned: false,
    isArchived: false,
    isMuted: true,
    lastMessagePreview: 'TLS termination and Nginx WebSocket upgrade rules for /app on Reverb are live.',
    lastMessageTime: 'Yesterday',
    lastMessageSenderId: 'u-elena',
    lastMessageStatus: 'read',
    reverbChannel: 'presence-chat.conv-elena',
    hasMoreHistory: false,
  },
  {
    id: 'conv-david',
    type: 'private',
    title: 'David Park',
    subtitle: 'Principal Product Manager',
    avatarUrl: MOCK_USERS['u-david'].avatarUrl,
    avatarFallback: 'DP',
    participants: [CURRENT_USER, MOCK_USERS['u-david']],
    unreadCount: 0,
    isPinned: false,
    isArchived: true,
    isMuted: false,
    lastMessagePreview: 'EmberChat v2.0 architecture specification has been archived.',
    lastMessageTime: 'Nov 10',
    lastMessageSenderId: 'u-david',
    lastMessageStatus: 'read',
    reverbChannel: 'presence-chat.conv-david',
    hasMoreHistory: false,
  },
];

export const INITIAL_MESSAGES_BY_CONV: Record<string, Message[]> = {
  'conv-sarah': [
    {
      id: 'msg-sarah-1',
      conversationId: 'conv-sarah',
      senderId: 'u-sarah',
      content: 'Hey Amirhossein! Just reviewed the latest Cyber-Glass design system output with Electric Indigo (#6366F1), Violet (#8B5CF6), and Emerald (#10B981) on #0F1117.',
      createdAtIso: '2026-11-03T16:15:00Z',
      timeLabel: '16:15',
      dateGroupLabel: 'Yesterday',
      status: 'read',
    },
    {
      id: 'msg-sarah-2',
      conversationId: 'conv-sarah',
      senderId: 'u-sarah',
      content: 'Attached the Cyber-Glass color token preview and WCAG AAA contrast verification sheet:',
      createdAtIso: '2026-11-03T16:16:00Z',
      timeLabel: '16:16',
      dateGroupLabel: 'Yesterday',
      status: 'read',
      attachments: [
        {
          id: 'att-ui-kit',
          type: 'image',
          name: 'CyberGlass-Indigo-Palette-v3.svg',
          sizeLabel: '1.4 MB',
          url: createDesignSystemPreviewSvg(),
          mimeType: 'image/svg+xml',
        },
      ],
    },
    {
      id: 'msg-sarah-3',
      conversationId: 'conv-sarah',
      senderId: 'me',
      content: 'Thanks Sarah! Wired all CSS custom properties in index.css and tailwind.config.js so outgoing bubbles use dynamic user accents and online/read states glow in #10B981.',
      createdAtIso: '2026-11-04T10:30:00Z',
      timeLabel: '10:30',
      dateGroupLabel: 'Today',
      status: 'read',
      replyTo: {
        messageId: 'msg-sarah-2',
        senderId: 'u-sarah',
        senderName: 'Sarah Jenkins',
        excerpt: 'Attached the Cyber-Glass color token preview and WCAG AAA contrast...',
      },
      reactions: [
        { emoji: '🔥', count: 2, reactedByMe: true, users: ['Sarah Jenkins', 'You'] },
        { emoji: '❤️', count: 1, reactedByMe: false, users: ['Sarah Jenkins'] },
      ],
    },
    {
      id: 'msg-sarah-4',
      conversationId: 'conv-sarah',
      senderId: 'me',
      content: 'Also built Optimistic UI delivery states: messages appear immediately with a clock icon, flip to a single check upon 201 Created, and upgrade to emerald double-checks on .MessageRead.',
      createdAtIso: '2026-11-04T10:32:00Z',
      timeLabel: '10:32',
      dateGroupLabel: 'Today',
      status: 'read',
      reactions: [
        { emoji: '🚀', count: 3, reactedByMe: true, users: ['Sarah Jenkins', 'Marcus Vance', 'You'] },
      ],
    },
    {
      id: 'msg-sarah-5',
      conversationId: 'conv-sarah',
      senderId: 'u-sarah',
      content: 'The Electric Indigo (#6366F1) palette and Emerald (#10B981) read receipts look super crisp—ready for demo!',
      createdAtIso: '2026-11-04T10:42:00Z',
      timeLabel: '10:42',
      dateGroupLabel: 'Today',
      status: 'read',
      replyTo: {
        messageId: 'msg-sarah-4',
        senderId: 'me',
        senderName: 'Amirhossein Aliloo',
        excerpt: 'Also built Optimistic UI delivery states: messages appear immediately...',
      },
      reactions: [
        { emoji: '👏', count: 2, reactedByMe: false, users: ['Sarah Jenkins', 'Marcus Vance'] },
        { emoji: '✨', count: 1, reactedByMe: true, users: ['You'] },
      ],
    },
  ],
  'conv-architecture-group': [
    {
      id: 'msg-grp-1',
      conversationId: 'conv-architecture-group',
      senderId: 'u-elena',
      content: 'Team, the Redis 7 cluster for Laravel Reverb Presence channels is live on staging.',
      createdAtIso: '2026-11-04T09:20:00Z',
      timeLabel: '09:20',
      dateGroupLabel: 'Today',
      status: 'read',
    },
    {
      id: 'msg-grp-2',
      conversationId: 'conv-architecture-group',
      senderId: 'me',
      content: 'Awesome Elena! On the client side, useChatRealtime follows echo.join("chat." + conversationId) with .here(), .joining(), .leaving(), and listenForWhisper("typing").',
      createdAtIso: '2026-11-04T09:45:00Z',
      timeLabel: '09:45',
      dateGroupLabel: 'Today',
      status: 'read',
    },
    {
      id: 'msg-grp-3',
      conversationId: 'conv-architecture-group',
      senderId: 'u-marcus',
      content: 'Attached the Reverb + Redis pub/sub and Eloquent N+1 elimination architecture diagram for the Telemetry HUD reference:',
      createdAtIso: '2026-11-04T11:10:00Z',
      timeLabel: '11:10',
      dateGroupLabel: 'Today',
      status: 'read',
      attachments: [
        {
          id: 'att-arch-diag',
          type: 'image',
          name: 'Laravel-Reverb-Redis-Architecture.svg',
          sizeLabel: '2.1 MB',
          url: createArchitectureDiagramSvg(),
          mimeType: 'image/svg+xml',
        },
        {
          id: 'att-Broadcast-doc',
          type: 'file',
          name: 'Reverb-Sanctum-API-Contract-v3.pdf',
          sizeLabel: '840 KB',
          url: '#document-preview',
          mimeType: 'application/pdf',
        },
      ],
    },
    {
      id: 'msg-grp-4',
      conversationId: 'conv-architecture-group',
      senderId: 'u-marcus',
      content: 'Final Eager Loading benchmark across 100k message rows clocked in under 14ms.',
      createdAtIso: '2026-11-04T11:15:00Z',
      timeLabel: '11:15',
      dateGroupLabel: 'Today',
      status: 'read',
    },
  ],
  'conv-marcus': [
    {
      id: 'msg-marcus-1',
      conversationId: 'conv-marcus',
      senderId: 'me',
      content: 'Hey Marcus, please make sure the MessageSent broadcast echoes back the client tempId so Optimistic UI transitions cleanly without DOM flicker.',
      createdAtIso: '2026-11-04T09:12:00Z',
      timeLabel: '09:12',
      dateGroupLabel: 'Today',
      status: 'read',
    },
    {
      id: 'msg-marcus-2',
      conversationId: 'conv-marcus',
      senderId: 'u-marcus',
      content: 'MessageSent WebSocket payload now includes tempId matching the frontend hook contract.',
      createdAtIso: '2026-11-04T09:50:00Z',
      timeLabel: '09:50',
      dateGroupLabel: 'Today',
      status: 'read',
      attachments: [
        {
          id: 'att-code-1',
          type: 'code',
          name: 'app/Events/MessageSent.php',
          sizeLabel: '2.4 KB',
          url: '#code-snippet',
          mimeType: 'text/x-php',
          codeSnippet: `class MessageSent implements ShouldBroadcastNow {\n  public function broadcastOn(): array {\n    return [new PresenceChannel('chat.' . $this->message->conversation_id)];\n  }\n}`,
        },
      ],
    },
  ],
  'conv-design-guild': [
    {
      id: 'msg-dg-1',
      conversationId: 'conv-design-guild',
      senderId: 'u-sarah',
      content: 'Folks, remember to stick to Tailwind CSS logical spacing utilities (ms-, me-, ps-, pe-) for consistent layout behavior.',
      createdAtIso: '2026-11-03T14:20:00Z',
      timeLabel: '14:20',
      dateGroupLabel: 'Yesterday',
      status: 'read',
    },
    {
      id: 'msg-dg-2',
      conversationId: 'conv-design-guild',
      senderId: 'me',
      content: 'Typing Whisper indicator animation shipped with zero layout shift.',
      createdAtIso: '2026-11-03T15:05:00Z',
      timeLabel: '15:05',
      dateGroupLabel: 'Yesterday',
      status: 'read',
    },
  ],
  'conv-elena': [
    {
      id: 'msg-elena-1',
      conversationId: 'conv-elena',
      senderId: 'u-elena',
      content: 'TLS termination and Nginx WebSocket upgrade rules for /app on Reverb are live.',
      createdAtIso: '2026-11-03T11:40:00Z',
      timeLabel: '11:40',
      dateGroupLabel: 'Yesterday',
      status: 'read',
    },
  ],
  'conv-david': [
    {
      id: 'msg-david-1',
      conversationId: 'conv-david',
      senderId: 'u-david',
      content: 'EmberChat v1.4 architecture specification has been archived.',
      createdAtIso: '2026-10-31T17:00:00Z',
      timeLabel: '17:00',
      dateGroupLabel: 'Nov 10, 2026',
      status: 'read',
    },
  ],
};

/**
 * Older paginated messages returned when scrolling to the top of a conversation (Cursor Pagination demo).
 */
export const OLDER_PAGINATED_MESSAGES_BY_CONV: Record<string, Message[]> = {
  'conv-sarah': [
    {
      id: 'msg-sarah-old-1',
      conversationId: 'conv-sarah',
      senderId: 'me',
      content: 'Hey Sarah, for the EmberChat enterprise messaging workspace, what do you think about pairing Midnight Slate (#090A0F) with Cyber Blue (#3B82F6) and Emerald Neon (#10B981) accents?',
      createdAtIso: '2026-11-01T09:15:00Z',
      timeLabel: '09:15',
      dateGroupLabel: 'Nov 12, 2026',
      status: 'read',
    },
    {
      id: 'msg-sarah-old-2',
      conversationId: 'conv-sarah',
      senderId: 'u-sarah',
      content: 'Love it! That high-contrast palette feels crisp and focused without causing eye fatigue during long engineering sessions.',
      createdAtIso: '2026-11-01T09:22:00Z',
      timeLabel: '09:22',
      dateGroupLabel: 'Nov 12, 2026',
      status: 'read',
    },
  ],
  'conv-architecture-group': [
    {
      id: 'msg-grp-old-1',
      conversationId: 'conv-architecture-group',
      senderId: 'u-marcus',
      content: 'Recommend using Laravel cursorPaginate() for message history so we avoid O(N) OFFSET scans on million-row tables.',
      createdAtIso: '2026-11-02T11:00:00Z',
      timeLabel: '11:00',
      dateGroupLabel: 'Nov 13, 2026',
      status: 'read',
    },
    {
      id: 'msg-grp-old-2',
      conversationId: 'conv-architecture-group',
      senderId: 'me',
      content: 'Agreed — the Top Scroll Observer on the React viewport is ready to pull the next cursor batch seamlessly.',
      createdAtIso: '2026-11-02T11:08:00Z',
      timeLabel: '11:08',
      dateGroupLabel: 'Nov 13, 2026',
      status: 'read',
    },
  ],
  'conv-marcus': [
    {
      id: 'msg-marcus-old-1',
      conversationId: 'conv-marcus',
      senderId: 'u-marcus',
      content: 'Verified private/presence WebSocket channel authorization at /api/broadcasting/auth using Laravel Sanctum.',
      createdAtIso: '2026-11-02T16:40:00Z',
      timeLabel: '16:40',
      dateGroupLabel: 'Nov 13, 2026',
      status: 'read',
    },
  ],
};

export const SIMULATED_INCOMING_MESSAGES: Record<string, string[]> = {
  'conv-sarah': [
    'Just verified desktop & mobile viewports — real-time message delivery and Emerald read receipts look buttery smooth! ✨',
    'By the way, the shared media gallery and file preview drawer look super clean too.',
  ],
  'conv-architecture-group': [
    'Load test passed with 5,000 concurrent Presence channel connections on Laravel Reverb with zero dropped frames! 🚀',
    'Redis cache hit ratio on recent conversation fetches just hit 98.4%.',
  ],
  'conv-marcus': [
    'Inspected Eloquent queries with with([\'user\', \'replyTo\', \'attachments\']) — zero N+1 warnings across the board.',
  ],
  default: [
    'Hey! This is a real-time simulated WebSocket event (MessageSent) delivered via Laravel Reverb.',
  ],
};
