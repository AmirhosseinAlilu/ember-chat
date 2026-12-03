<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ConversationTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected User $peer;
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

        $this->token = $this->user->createToken('test')->plainTextToken;
    }

    public function test_user_can_list_conversations(): void
    {
        $conv = Conversation::create([
            'slug' => 'conv-sarah',
            'type' => 'private',
            'created_by' => $this->user->id,
        ]);

        $conv->users()->attach([
            $this->user->id => ['role' => 'admin', 'is_pinned' => true, 'is_archived' => false, 'joined_at' => now()],
            $this->peer->id => ['role' => 'member', 'is_pinned' => false, 'is_archived' => false, 'joined_at' => now()],
        ]);

        $msg = Message::create([
            'conversation_id' => $conv->id,
            'user_id' => $this->peer->id,
            'content' => 'Hey, the color palette is approved!',
            'status' => 'sent',
        ]);
        $conv->update(['last_message_id' => $msg->id]);

        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->getJson('/api/conversations');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', 'conv-sarah')
            ->assertJsonPath('data.0.title', 'Sarah Jenkins')
            ->assertJsonPath('data.0.isPinned', true)
            ->assertJsonPath('data.0.unreadCount', 1);
    }

    public function test_user_can_create_private_conversation(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->postJson('/api/conversations', [
                'type' => 'private',
                'userId' => 'u-sarah',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.type', 'private')
            ->assertJsonPath('data.title', 'Sarah Jenkins');

        $this->assertDatabaseHas('conversations', [
            'type' => 'private',
            'created_by' => $this->user->id,
        ]);
    }

    public function test_creating_duplicate_private_conversation_returns_existing(): void
    {
        $conv = Conversation::create([
            'slug' => 'conv-existing',
            'type' => 'private',
            'created_by' => $this->user->id,
        ]);
        $conv->users()->attach([
            $this->user->id => ['role' => 'admin', 'joined_at' => now()],
            $this->peer->id => ['role' => 'member', 'joined_at' => now()],
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->postJson('/api/conversations', [
                'type' => 'private',
                'userId' => 'u-sarah',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.id', 'conv-existing');
    }

    public function test_user_can_create_group_conversation(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->postJson('/api/conversations', [
                'type' => 'group',
                'title' => 'Infrastructure Working Group',
                'subtitle' => 'Messaging Architecture',
                'userIds' => ['u-sarah'],
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.type', 'group')
            ->assertJsonPath('data.title', 'Infrastructure Working Group');

        $this->assertDatabaseHas('conversations', [
            'type' => 'group',
            'title' => 'Infrastructure Working Group',
        ]);
    }

    public function test_user_can_toggle_pin(): void
    {
        $conv = Conversation::create([
            'slug' => 'conv-test',
            'type' => 'private',
        ]);
        $conv->users()->attach([
            $this->user->id => ['role' => 'admin', 'is_pinned' => false, 'joined_at' => now()],
            $this->peer->id => ['role' => 'member', 'is_pinned' => false, 'joined_at' => now()],
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->patchJson("/api/conversations/{$conv->slug}/pin");

        $response->assertStatus(200)
            ->assertJsonPath('isPinned', true);

        $this->assertDatabaseHas('conversation_user', [
            'conversation_id' => $conv->id,
            'user_id' => $this->user->id,
            'is_pinned' => 1,
        ]);
    }

    public function test_user_can_toggle_archive(): void
    {
        $conv = Conversation::create([
            'slug' => 'conv-test',
            'type' => 'private',
        ]);
        $conv->users()->attach([
            $this->user->id => ['role' => 'admin', 'is_archived' => false, 'joined_at' => now()],
            $this->peer->id => ['role' => 'member', 'is_archived' => false, 'joined_at' => now()],
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->patchJson("/api/conversations/{$conv->slug}/archive");

        $response->assertStatus(200)
            ->assertJsonPath('isArchived', true);

        $this->assertDatabaseHas('conversation_user', [
            'conversation_id' => $conv->id,
            'user_id' => $this->user->id,
            'is_archived' => 1,
        ]);
    }
}
