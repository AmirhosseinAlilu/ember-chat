<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ReactionTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected Conversation $conversation;
    protected Message $message;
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

        $this->conversation = Conversation::create([
            'slug' => 'conv-test',
            'type' => 'private',
        ]);
        $this->conversation->users()->attach([
            $this->user->id => ['role' => 'admin', 'joined_at' => now()],
        ]);

        $this->message = Message::create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->user->id,
            'content' => 'Reaction test message',
            'status' => 'sent',
        ]);

        $this->token = $this->user->createToken('test')->plainTextToken;
    }

    public function test_user_can_toggle_reaction_on_and_off(): void
    {
        // 1. Toggle ON: fire emoji 🔥
        $response1 = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->postJson("/api/messages/{$this->message->id}/reactions", [
                'emoji' => '🔥',
            ]);

        $response1->assertStatus(200)
            ->assertJsonPath('data.reactions.0.emoji', '🔥')
            ->assertJsonPath('data.reactions.0.count', 1)
            ->assertJsonPath('data.reactions.0.reactedByMe', true);

        $this->assertDatabaseHas('message_reactions', [
            'message_id' => $this->message->id,
            'user_id' => $this->user->id,
            'emoji' => '🔥',
        ]);

        // 2. Toggle OFF: fire emoji 🔥 again
        $response2 = $this->withHeader('Authorization', "Bearer {$this->token}")
            ->postJson("/api/messages/{$this->message->id}/reactions", [
                'emoji' => '🔥',
            ]);

        $response2->assertStatus(200)
            ->assertJsonCount(0, 'data.reactions');

        $this->assertDatabaseMissing('message_reactions', [
            'message_id' => $this->message->id,
            'user_id' => $this->user->id,
            'emoji' => '🔥',
        ]);
    }
}
