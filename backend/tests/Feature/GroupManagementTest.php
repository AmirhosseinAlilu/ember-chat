<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class GroupManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $member;
    protected User $outsider;
    protected Conversation $group;
    protected string $adminToken;
    protected string $memberToken;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::create([
            'slug' => 'u-admin',
            'name' => 'Group Admin',
            'username' => 'admin_user',
            'email' => 'admin@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $this->member = User::create([
            'slug' => 'u-member',
            'name' => 'Regular Member',
            'username' => 'member_user',
            'email' => 'member@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $this->outsider = User::create([
            'slug' => 'u-outsider',
            'name' => 'External Candidate',
            'username' => 'outsider_user',
            'email' => 'outsider@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $this->group = Conversation::create([
            'slug' => 'conv-architecture',
            'type' => 'group',
            'title' => 'Architecture Guild',
            'subtitle' => 'Laravel & WebSocket Infrastructure',
            'created_by' => $this->admin->id,
            'accent_color' => '#6366F1',
        ]);

        $this->group->users()->attach([
            $this->admin->id => ['role' => 'admin', 'joined_at' => now()],
            $this->member->id => ['role' => 'member', 'joined_at' => now()],
        ]);

        $this->adminToken = $this->admin->createToken('admin')->plainTextToken;
        $this->memberToken = $this->member->createToken('member')->plainTextToken;
    }

    public function test_user_can_view_group_metadata(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->memberToken}")
            ->getJson("/api/groups/{$this->group->slug}");

        $response->assertStatus(200)
            ->assertJsonPath('data.groupId', 'conv-architecture')
            ->assertJsonPath('data.name', 'Architecture Guild')
            ->assertJsonCount(2, 'data.members');
    }

    public function test_admin_can_update_group_settings(): void
    {
        $payload = [
            'name' => 'Reverb Engineering Squad',
            'description' => 'WebSocket scaling and backend query telemetry',
            'avatarColorHex' => '#10B981',
        ];

        $response = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->putJson("/api/groups/{$this->group->slug}", $payload);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'Reverb Engineering Squad')
            ->assertJsonPath('data.description', 'WebSocket scaling and backend query telemetry')
            ->assertJsonPath('data.avatarColorHex', '#10B981');

        $this->assertDatabaseHas('conversations', [
            'id' => $this->group->id,
            'title' => 'Reverb Engineering Squad',
            'accent_color' => '#10B981',
        ]);
    }

    public function test_non_admin_cannot_update_group_settings(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->memberToken}")
            ->putJson("/api/groups/{$this->group->slug}", [
                'name' => 'Unauthorized Rename',
                'description' => 'Should be rejected with 403',
            ]);

        $response->assertStatus(403);
    }

    public function test_admin_can_add_members_to_group(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson("/api/groups/{$this->group->slug}/members", [
                'userIds' => ['u-outsider'],
            ]);

        $response->assertStatus(200)
            ->assertJsonCount(3, 'data.members');

        $this->assertDatabaseHas('conversation_user', [
            'conversation_id' => $this->group->id,
            'user_id' => $this->outsider->id,
            'role' => 'member',
        ]);
    }

    public function test_admin_can_change_member_role(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->patchJson("/api/groups/{$this->group->slug}/members/{$this->member->slug}", [
                'newRole' => 'admin',
            ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('conversation_user', [
            'conversation_id' => $this->group->id,
            'user_id' => $this->member->id,
            'role' => 'admin',
        ]);
    }

    public function test_admin_can_remove_member(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->deleteJson("/api/groups/{$this->group->slug}/members/{$this->member->slug}");

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data.members');

        $this->assertDatabaseMissing('conversation_user', [
            'conversation_id' => $this->group->id,
            'user_id' => $this->member->id,
        ]);
    }

    public function test_member_can_leave_group(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->memberToken}")
            ->deleteJson("/api/groups/{$this->group->slug}/leave");

        $response->assertStatus(200)
            ->assertJsonPath('message', 'You have left the group.');

        $this->assertDatabaseMissing('conversation_user', [
            'conversation_id' => $this->group->id,
            'user_id' => $this->member->id,
        ]);
    }
}
