<?php

namespace Database\Seeders;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\MessageReaction;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with international engineering team data.
     */
    public function run(): void
    {
        // 1. Create Organization Users
        $usersData = [
            'me' => [
                'slug' => 'me',
                'name' => 'Amirhossein Aliloo',
                'username' => 'amir_arch',
                'email' => 'amir@emberchat.dev',
                'password' => Hash::make('password123'),
                'role_title' => 'Principal Frontend & Realtime Systems Architect',
                'department' => 'Platform Core Team',
                'bio' => 'Designing high-throughput React 19, TypeScript & Laravel Reverb platforms with Optimistic UI and distributed caching.',
                'accent_color' => '#6366F1',
                'presence' => 'online',
                'last_seen_at' => now(),
                'sound_alerts' => true,
                'desktop_notifications' => true,
                'theme' => 'dark',
            ],
            'u-sarah' => [
                'slug' => 'u-sarah',
                'name' => 'Sarah Jenkins',
                'username' => 'sarah_jenkins',
                'email' => 'sarah@emberchat.dev',
                'password' => Hash::make('password123'),
                'role_title' => 'Lead Product Designer',
                'department' => 'Design Systems & UX',
                'bio' => 'Leading the Cyber-Glass / Electric Indigo design system and WCAG AAA accessibility across web & mobile.',
                'accent_color' => '#8B5CF6',
                'presence' => 'online',
                'last_seen_at' => now(),
                'sound_alerts' => true,
                'desktop_notifications' => true,
                'theme' => 'dark',
            ],
            'u-marcus' => [
                'slug' => 'u-marcus',
                'name' => 'Marcus Vance',
                'username' => 'marcus_backend',
                'email' => 'marcus@emberchat.dev',
                'password' => Hash::make('password123'),
                'role_title' => 'Staff Backend & Laravel Architect',
                'department' => 'Infrastructure & Core API',
                'bio' => 'Architecting Laravel Reverb WebSocket clusters, Horizon queues, and high-concurrency Redis pub/sub pipelines.',
                'accent_color' => '#3B82F6',
                'presence' => 'online',
                'last_seen_at' => now(),
                'sound_alerts' => true,
                'desktop_notifications' => true,
                'theme' => 'dark',
            ],
            'u-elena' => [
                'slug' => 'u-elena',
                'name' => 'Elena Rostova',
                'username' => 'elena_sre',
                'email' => 'elena@emberchat.dev',
                'password' => Hash::make('password123'),
                'role_title' => 'Senior DevOps & SRE Engineer',
                'department' => 'Cloud Operations & SRE',
                'bio' => 'Scaling Kubernetes clusters, WebSocket load balancing, and maintaining sub-20ms API latency.',
                'accent_color' => '#10B981',
                'presence' => 'away',
                'last_seen_at' => now()->subMinutes(15),
                'sound_alerts' => true,
                'desktop_notifications' => true,
                'theme' => 'dark',
            ],
            'u-david' => [
                'slug' => 'u-david',
                'name' => 'David Park',
                'username' => 'david_pm',
                'email' => 'david@emberchat.dev',
                'password' => Hash::make('password123'),
                'role_title' => 'Principal Product Manager',
                'department' => 'Product Management',
                'bio' => 'Driving the enterprise collaboration roadmap and real-time messaging experience metrics.',
                'accent_color' => '#94A3B8',
                'presence' => 'offline',
                'last_seen_at' => now()->subHours(2),
                'sound_alerts' => true,
                'desktop_notifications' => true,
                'theme' => 'dark',
            ],
            'u-liam' => [
                'slug' => 'u-liam',
                'name' => 'Liam Carter',
                'username' => 'liam_sec',
                'email' => 'liam@emberchat.dev',
                'password' => Hash::make('password123'),
                'role_title' => 'Senior Cloud Security & AppSec Engineer',
                'department' => 'Information Security',
                'bio' => 'Hardening Sanctum SPA authentication, presence channel authorization, and zero-trust API boundaries.',
                'accent_color' => '#3B82F6',
                'presence' => 'online',
                'last_seen_at' => now(),
                'sound_alerts' => true,
                'desktop_notifications' => true,
                'theme' => 'dark',
            ],
            'u-priya' => [
                'slug' => 'u-priya',
                'name' => 'Priya Nair',
                'username' => 'priya_qa',
                'email' => 'priya@emberchat.dev',
                'password' => Hash::make('password123'),
                'role_title' => 'QA Lead & Playwright Automation',
                'department' => 'Quality Engineering',
                'bio' => 'Owning end-to-end WebSocket reliability suites and cross-browser regression pipelines.',
                'accent_color' => '#10B981',
                'presence' => 'online',
                'last_seen_at' => now(),
                'sound_alerts' => true,
                'desktop_notifications' => true,
                'theme' => 'dark',
            ],
            'u-noah' => [
                'slug' => 'u-noah',
                'name' => 'Noah Bennett',
                'username' => 'noah_dba',
                'email' => 'noah@emberchat.dev',
                'password' => Hash::make('password123'),
                'role_title' => 'Database & Redis Cluster Architect',
                'department' => 'Data Infrastructure',
                'bio' => 'Optimizing composite B-Tree indexes, cursor pagination seeks, and multi-node Redis caching.',
                'accent_color' => '#8B5CF6',
                'presence' => 'away',
                'last_seen_at' => now()->subMinutes(25),
                'sound_alerts' => true,
                'desktop_notifications' => true,
                'theme' => 'dark',
            ],
            'u-claire' => [
                'slug' => 'u-claire',
                'name' => 'Claire Moreau',
                'username' => 'claire_fe',
                'email' => 'claire@emberchat.dev',
                'password' => Hash::make('password123'),
                'role_title' => 'Senior React & Design Systems Engineer',
                'department' => 'Frontend Engineering',
                'bio' => 'Building accessible UI primitives, motion choreography, and responsive Tailwind CSS v4 layouts.',
                'accent_color' => '#F59E0B',
                'presence' => 'online',
                'last_seen_at' => now(),
                'sound_alerts' => true,
                'desktop_notifications' => true,
                'theme' => 'dark',
            ],
        ];

        $users = [];
        foreach ($usersData as $key => $userData) {
            $users[$key] = User::updateOrCreate(['slug' => $userData['slug']], $userData);
        }

        // 2. Create Conversations
        $convs = [];

        // conv-sarah
        $convs['conv-sarah'] = Conversation::create([
            'slug' => 'conv-sarah',
            'type' => 'private',
            'created_by' => $users['me']->id,
            'accent_color' => '#8B5CF6',
        ]);
        $convs['conv-sarah']->users()->attach([
            $users['me']->id => ['role' => 'admin', 'is_pinned' => true, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(5)],
            $users['u-sarah']->id => ['role' => 'member', 'is_pinned' => true, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(5)],
        ]);

        // conv-architecture-group
        $convs['conv-architecture-group'] = Conversation::create([
            'slug' => 'conv-architecture-group',
            'type' => 'group',
            'title' => 'Laravel Reverb & Infrastructure Guild',
            'subtitle' => '4 members · 3 online',
            'created_by' => $users['me']->id,
            'accent_color' => '#6366F1',
        ]);
        $convs['conv-architecture-group']->users()->attach([
            $users['me']->id => ['role' => 'admin', 'is_pinned' => true, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(10)],
            $users['u-marcus']->id => ['role' => 'admin', 'is_pinned' => true, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(10)],
            $users['u-sarah']->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(9)],
            $users['u-elena']->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(8)],
        ]);

        // conv-marcus
        $convs['conv-marcus'] = Conversation::create([
            'slug' => 'conv-marcus',
            'type' => 'private',
            'created_by' => $users['me']->id,
            'accent_color' => '#6366F1',
        ]);
        $convs['conv-marcus']->users()->attach([
            $users['me']->id => ['role' => 'admin', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(6)],
            $users['u-marcus']->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(6)],
        ]);

        // conv-design-guild
        $convs['conv-design-guild'] = Conversation::create([
            'slug' => 'conv-design-guild',
            'type' => 'group',
            'title' => 'UI/UX & Frontend Performance Guild',
            'subtitle' => '5 members · 3 online',
            'created_by' => $users['u-sarah']->id,
            'accent_color' => '#8B5CF6',
        ]);
        $convs['conv-design-guild']->users()->attach([
            $users['u-sarah']->id => ['role' => 'admin', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(14)],
            $users['me']->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(14)],
            $users['u-david']->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(12)],
            $users['u-elena']->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(12)],
            $users['u-marcus']->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(10)],
        ]);

        // conv-elena
        $convs['conv-elena'] = Conversation::create([
            'slug' => 'conv-elena',
            'type' => 'private',
            'created_by' => $users['me']->id,
            'accent_color' => '#10B981',
        ]);
        $convs['conv-elena']->users()->attach([
            $users['me']->id => ['role' => 'admin', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => true, 'joined_at' => now()->subDays(7)],
            $users['u-elena']->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(7)],
        ]);

        // conv-david
        $convs['conv-david'] = Conversation::create([
            'slug' => 'conv-david',
            'type' => 'private',
            'created_by' => $users['me']->id,
            'accent_color' => '#94A3B8',
        ]);
        $convs['conv-david']->users()->attach([
            $users['me']->id => ['role' => 'admin', 'is_pinned' => false, 'is_archived' => true, 'is_muted' => false, 'joined_at' => now()->subDays(15)],
            $users['u-david']->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'is_muted' => false, 'joined_at' => now()->subDays(15)],
        ]);

        // 3. Seed Messages
        $today = now();
        $yesterday = now()->subDay();
        $fourDaysAgo = now()->subDays(4);
        $threeDaysAgo = now()->subDays(3);
        $fiveDaysAgo = now()->subDays(5);

        // conv-sarah older messages
        Message::create([
            'temp_id' => 'msg-sarah-old-1',
            'conversation_id' => $convs['conv-sarah']->id,
            'user_id' => $users['me']->id,
            'content' => 'Hey Sarah, for the EmberChat enterprise messaging workspace, what do you think about pairing Midnight Slate (#090A0F) with Cyber Blue (#3B82F6) and Emerald Neon (#10B981) accents?',
            'status' => 'read',
            'created_at' => $fourDaysAgo->copy()->setTime(9, 15),
        ]);

        Message::create([
            'temp_id' => 'msg-sarah-old-2',
            'conversation_id' => $convs['conv-sarah']->id,
            'user_id' => $users['u-sarah']->id,
            'content' => 'Love it! That high-contrast palette feels crisp and focused without causing eye fatigue during long engineering sessions.',
            'status' => 'read',
            'created_at' => $fourDaysAgo->copy()->setTime(9, 22),
        ]);

        // conv-sarah initial messages
        Message::create([
            'temp_id' => 'msg-sarah-1',
            'conversation_id' => $convs['conv-sarah']->id,
            'user_id' => $users['u-sarah']->id,
            'content' => 'Hey Amirhossein! Just reviewed the latest Cyber-Glass design system output with Electric Indigo (#6366F1), Violet (#8B5CF6), and Emerald (#10B981) on #0F1117.',
            'status' => 'read',
            'created_at' => $yesterday->copy()->setTime(16, 15),
        ]);

        $m2 = Message::create([
            'temp_id' => 'msg-sarah-2',
            'conversation_id' => $convs['conv-sarah']->id,
            'user_id' => $users['u-sarah']->id,
            'content' => 'Attached the Cyber-Glass color token preview and WCAG AAA contrast verification sheet:',
            'status' => 'read',
            'created_at' => $yesterday->copy()->setTime(16, 16),
        ]);
        $m2->attachments()->create([
            'type' => 'image',
            'name' => 'CyberGlass-Indigo-Palette-v3.svg',
            'size_label' => '1.4 MB',
            'url' => '#design-preview',
            'mime_type' => 'image/svg+xml',
        ]);

        $m3 = Message::create([
            'temp_id' => 'msg-sarah-3',
            'conversation_id' => $convs['conv-sarah']->id,
            'user_id' => $users['me']->id,
            'reply_to_id' => $m2->id,
            'content' => 'Thanks Sarah! Wired all CSS custom properties in index.css and tailwind.config.js so outgoing bubbles use dynamic user accents and online/read states glow in #10B981.',
            'status' => 'read',
            'created_at' => $today->copy()->setTime(10, 30),
        ]);
        MessageReaction::create(['message_id' => $m3->id, 'user_id' => $users['u-sarah']->id, 'emoji' => '🔥']);
        MessageReaction::create(['message_id' => $m3->id, 'user_id' => $users['me']->id, 'emoji' => '🔥']);
        MessageReaction::create(['message_id' => $m3->id, 'user_id' => $users['u-sarah']->id, 'emoji' => '❤️']);

        $m4 = Message::create([
            'temp_id' => 'msg-sarah-4',
            'conversation_id' => $convs['conv-sarah']->id,
            'user_id' => $users['me']->id,
            'content' => 'Also built Optimistic UI delivery states: messages appear immediately with a clock icon, flip to a single check upon 201 Created, and upgrade to emerald double-checks on .MessageRead.',
            'status' => 'read',
            'created_at' => $today->copy()->setTime(10, 32),
        ]);
        MessageReaction::create(['message_id' => $m4->id, 'user_id' => $users['u-sarah']->id, 'emoji' => '🚀']);
        MessageReaction::create(['message_id' => $m4->id, 'user_id' => $users['u-marcus']->id, 'emoji' => '🚀']);
        MessageReaction::create(['message_id' => $m4->id, 'user_id' => $users['me']->id, 'emoji' => '🚀']);

        $m5 = Message::create([
            'temp_id' => 'msg-sarah-5',
            'conversation_id' => $convs['conv-sarah']->id,
            'user_id' => $users['u-sarah']->id,
            'reply_to_id' => $m4->id,
            'content' => 'The Electric Indigo (#6366F1) palette and Emerald (#10B981) read receipts look super crisp—ready for demo!',
            'status' => 'read',
            'created_at' => $today->copy()->setTime(10, 42),
        ]);
        MessageReaction::create(['message_id' => $m5->id, 'user_id' => $users['u-sarah']->id, 'emoji' => '👏']);
        MessageReaction::create(['message_id' => $m5->id, 'user_id' => $users['u-marcus']->id, 'emoji' => '👏']);
        MessageReaction::create(['message_id' => $m5->id, 'user_id' => $users['me']->id, 'emoji' => '✨']);

        $convs['conv-sarah']->update(['last_message_id' => $m5->id]);

        // conv-architecture-group messages
        Message::create([
            'temp_id' => 'msg-grp-old-1',
            'conversation_id' => $convs['conv-architecture-group']->id,
            'user_id' => $users['u-marcus']->id,
            'content' => 'Recommend using Laravel cursorPaginate() for message history so we avoid O(N) OFFSET scans on million-row tables.',
            'status' => 'read',
            'created_at' => $threeDaysAgo->copy()->setTime(11, 0),
        ]);

        Message::create([
            'temp_id' => 'msg-grp-old-2',
            'conversation_id' => $convs['conv-architecture-group']->id,
            'user_id' => $users['me']->id,
            'content' => 'Agreed — the Top Scroll Observer on the React viewport is ready to pull the next cursor batch seamlessly.',
            'status' => 'read',
            'created_at' => $threeDaysAgo->copy()->setTime(11, 8),
        ]);

        Message::create([
            'temp_id' => 'msg-grp-1',
            'conversation_id' => $convs['conv-architecture-group']->id,
            'user_id' => $users['u-elena']->id,
            'content' => 'Team, the Redis 7 cluster for Laravel Reverb Presence channels is live on staging.',
            'status' => 'read',
            'created_at' => $today->copy()->setTime(9, 20),
        ]);

        Message::create([
            'temp_id' => 'msg-grp-2',
            'conversation_id' => $convs['conv-architecture-group']->id,
            'user_id' => $users['me']->id,
            'content' => 'Awesome Elena! On the client side, useChatRealtime follows echo.join("chat." + conversationId) with .here(), .joining(), .leaving(), and listenForWhisper("typing").',
            'status' => 'read',
            'created_at' => $today->copy()->setTime(9, 45),
        ]);

        $mg3 = Message::create([
            'temp_id' => 'msg-grp-3',
            'conversation_id' => $convs['conv-architecture-group']->id,
            'user_id' => $users['u-marcus']->id,
            'content' => 'Attached the Reverb + Redis pub/sub and Eloquent N+1 elimination architecture diagram for the Telemetry HUD reference:',
            'status' => 'read',
            'created_at' => $today->copy()->setTime(11, 10),
        ]);
        $mg3->attachments()->create([
            'type' => 'image',
            'name' => 'Laravel-Reverb-Redis-Architecture.svg',
            'size_label' => '2.1 MB',
            'url' => '#diagram-preview',
            'mime_type' => 'image/svg+xml',
        ]);
        $mg3->attachments()->create([
            'type' => 'file',
            'name' => 'Reverb-Sanctum-API-Contract-v3.pdf',
            'size_label' => '840 KB',
            'url' => '#document-preview',
            'mime_type' => 'application/pdf',
        ]);

        $mg4 = Message::create([
            'temp_id' => 'msg-grp-4',
            'conversation_id' => $convs['conv-architecture-group']->id,
            'user_id' => $users['u-marcus']->id,
            'content' => 'Final Eager Loading benchmark across 100k message rows clocked in under 14ms.',
            'status' => 'read',
            'created_at' => $today->copy()->setTime(11, 15),
        ]);
        $convs['conv-architecture-group']->update(['last_message_id' => $mg4->id]);

        // conv-marcus messages
        Message::create([
            'temp_id' => 'msg-marcus-old-1',
            'conversation_id' => $convs['conv-marcus']->id,
            'user_id' => $users['u-marcus']->id,
            'content' => 'Verified private/presence WebSocket channel authorization at /api/broadcasting/auth using Laravel Sanctum.',
            'status' => 'read',
            'created_at' => $threeDaysAgo->copy()->setTime(16, 40),
        ]);

        Message::create([
            'temp_id' => 'msg-marcus-1',
            'conversation_id' => $convs['conv-marcus']->id,
            'user_id' => $users['me']->id,
            'content' => 'Hey Marcus, please make sure the MessageSent broadcast echoes back the client tempId so Optimistic UI transitions cleanly without DOM flicker.',
            'status' => 'read',
            'created_at' => $today->copy()->setTime(9, 12),
        ]);

        $mk2 = Message::create([
            'temp_id' => 'msg-marcus-2',
            'conversation_id' => $convs['conv-marcus']->id,
            'user_id' => $users['u-marcus']->id,
            'content' => 'MessageSent WebSocket payload now includes tempId matching the frontend hook contract.',
            'status' => 'sent',
            'created_at' => $today->copy()->setTime(9, 50),
        ]);
        $mk2->attachments()->create([
            'type' => 'code',
            'name' => 'app/Events/MessageSent.php',
            'size_label' => '2.4 KB',
            'url' => '#code-snippet',
            'mime_type' => 'text/x-php',
            'code_snippet' => "class MessageSent implements ShouldBroadcastNow {\n  public function broadcastOn(): array {\n    return [new PresenceChannel('chat.' . \$this->message->conversation_id)];\n  }\n}",
        ]);
        $convs['conv-marcus']->update(['last_message_id' => $mk2->id]);

        // conv-design-guild messages
        Message::create([
            'temp_id' => 'msg-dg-1',
            'conversation_id' => $convs['conv-design-guild']->id,
            'user_id' => $users['u-sarah']->id,
            'content' => 'Folks, remember to stick to Tailwind CSS logical spacing utilities (ms-, me-, ps-, pe-) for consistent layout behavior.',
            'status' => 'read',
            'created_at' => $yesterday->copy()->setTime(14, 20),
        ]);

        $mdg2 = Message::create([
            'temp_id' => 'msg-dg-2',
            'conversation_id' => $convs['conv-design-guild']->id,
            'user_id' => $users['me']->id,
            'content' => 'Typing Whisper indicator animation shipped with zero layout shift.',
            'status' => 'read',
            'created_at' => $yesterday->copy()->setTime(15, 5),
        ]);
        $convs['conv-design-guild']->update(['last_message_id' => $mdg2->id]);

        // conv-elena messages
        $mn1 = Message::create([
            'temp_id' => 'msg-elena-1',
            'conversation_id' => $convs['conv-elena']->id,
            'user_id' => $users['u-elena']->id,
            'content' => 'TLS termination and Nginx WebSocket upgrade rules for /app on Reverb are live.',
            'status' => 'read',
            'created_at' => $yesterday->copy()->setTime(11, 40),
        ]);
        $convs['conv-elena']->update(['last_message_id' => $mn1->id]);

        // conv-david messages
        $ma1 = Message::create([
            'temp_id' => 'msg-david-1',
            'conversation_id' => $convs['conv-david']->id,
            'user_id' => $users['u-david']->id,
            'content' => 'EmberChat v2.0 architecture specification has been archived.',
            'status' => 'read',
            'created_at' => $fiveDaysAgo->copy()->setTime(17, 0),
        ]);
        $convs['conv-david']->update(['last_message_id' => $ma1->id]);
    }
}
