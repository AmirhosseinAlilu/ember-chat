<?php

namespace Tests\Feature;

use App\Events\MessageRead;
use App\Events\MessageSent;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MessageTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected User $peer;
    protected Conversation $conversation;
    protected string $token;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::create([
            'slug' => 'me',
            'name' => 'Amirhossein Aliloo',
            'username' => 'amir_arch',
            'email' => 'amir@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $this->peer = User::create([
            'slug' => 'u-sarah',
            'name' => 'Sarah Jenkins',
            'username' => 'sarah_jenkins',
            'email' => 'sarah@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $this->conversation = Conversation::create([
            'slug' => 'conv-sarah',
            'type' => 'private',
            'created_by' => $this->user->id,
        ]);

        $this->conversation->users()->attach([
            $this->user->id => ['role' => 'admin', 'joined_at' => now()],
            $this->peer->id => ['role' => 'member', 'joined_at' => now()],
        ]);

        $this->token = $this->user->createToken('test')->plainTextToken;
    }

    public function test_user_can_list_messages(): void
    {
        Message::create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->peer->id,
            'content' => 'First message',
            'status' => 'sent',
        ]);

        Message::create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->user->id,
            'content' => 'Second message',
            'status' => 'sent',
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->getJson("/api/conversations/{$this->conversation->slug}/messages");

        $response->assertStatus(200)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.content', 'First message')
            ->assertJsonPath('data.1.content', 'Second message');
    }

    public function test_user_can_send_message_and_broadcast_event(): void
    {
        Event::fake([MessageSent::class]);

        $payload = [
            'content' => 'WebSocket connection established.',
            'tempId' => 'temp-uuid-1234',
        ];

        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->postJson("/api/conversations/{$this->conversation->slug}/messages", $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.content', 'WebSocket connection established.')
            ->assertJsonPath('data.tempId', 'temp-uuid-1234')
            ->assertJsonPath('data.senderId', 'me')
            ->assertJsonPath('data.status', 'sent');

        $this->assertDatabaseHas('messages', [
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->user->id,
            'temp_id' => 'temp-uuid-1234',
        ]);

        Event::assertDispatched(MessageSent::class, function ($event) {
            return $event->message->temp_id === 'temp-uuid-1234';
        });
    }

    public function test_user_can_send_message_with_reply_and_attachment(): void
    {
        Event::fake();

        $original = Message::create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->peer->id,
            'content' => 'Is the color palette approved?',
            'status' => 'sent',
        ]);

        $payload = [
            'content' => 'Yes, all components are updated.',
            'replyToId' => $original->id,
            'attachments' => [
                [
                    'type' => 'code',
                    'name' => 'echo.ts',
                    'sizeLabel' => '2.4 KB',
                    'url' => '#code-view',
                    'mimeType' => 'text/typescript',
                    'codeSnippet' => 'export const echo = createEcho();',
                ],
            ],
        ];

        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->postJson("/api/conversations/{$this->conversation->slug}/messages", $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.replyTo.messageId', (string) $original->id)
            ->assertJsonCount(1, 'data.attachments')
            ->assertJsonPath('data.attachments.0.name', 'echo.ts');

        $this->assertDatabaseHas('message_attachments', [
            'name' => 'echo.ts',
            'type' => 'code',
        ]);
    }

    public function test_user_cannot_send_message_to_unjoined_conversation(): void
    {
        $outsider = User::create([
            'slug' => 'outsider',
            'name' => 'Outside User',
            'username' => 'outsider_user',
            'email' => 'outsider@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $outsiderToken = $outsider->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$outsiderToken}")
            ->postJson("/api/conversations/{$this->conversation->slug}/messages", [
                'content' => 'Unauthorized attempt',
            ]);

        $response->assertStatus(403);
    }

    public function test_user_can_mark_messages_as_read_and_broadcast_event(): void
    {
        Event::fake([MessageRead::class]);

        $msg = Message::create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->peer->id,
            'content' => 'Unread message',
            'status' => 'sent',
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->postJson("/api/conversations/{$this->conversation->slug}/read", [
                'messageId' => $msg->id,
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertEquals('read', $msg->fresh()->status);

        Event::assertDispatched(MessageRead::class, function ($event) use ($msg) {
            return $event->messageId === (string) $msg->id;
        });
    }
}
