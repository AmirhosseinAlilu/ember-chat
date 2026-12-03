<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BroadcastingAuthTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected User $outsider;
    protected Conversation $conversation;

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

        $this->outsider = User::create([
            'slug' => 'outsider',
            'name' => 'Outside User',
            'username' => 'outsider_user',
            'email' => 'outsider@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $this->conversation = Conversation::create([
            'slug' => 'conv-sarah',
            'type' => 'private',
            'created_by' => $this->user->id,
        ]);

        $this->conversation->users()->attach([
            $this->user->id => ['role' => 'admin', 'joined_at' => now()],
        ]);
    }

    public function test_participant_can_authenticate_presence_channel(): void
    {
        Sanctum::actingAs($this->user);

        $response = $this->postJson('/api/broadcasting/auth', [
            'socket_id' => '1234.5678',
            'channel_name' => "presence-chat.{$this->conversation->slug}",
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'auth',
                'channel_data',
            ]);

        $data = json_decode($response->json('channel_data'), true);
        $this->assertEquals((string) $this->user->id, (string) $data['user_id']);
        $this->assertEquals('me', $data['user_info']['id']);
        $this->assertEquals('Amirhossein Aliloo', $data['user_info']['name']);
    }

    public function test_non_participant_cannot_authenticate_presence_channel(): void
    {
        Sanctum::actingAs($this->outsider);

        $response = $this->postJson('/api/broadcasting/auth', [
            'socket_id' => '1234.5678',
            'channel_name' => "presence-chat.{$this->conversation->slug}",
        ]);

        $response->assertStatus(403);
    }
}
