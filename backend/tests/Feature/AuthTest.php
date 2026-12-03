<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_with_valid_data(): void
    {
        $payload = [
            'name' => 'Sarah Jenkins',
            'email' => 'sarah@emberchat.dev',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'avatarPresetId' => 'preset-violet',
        ];

        $response = $this->postJson('/api/register', $payload);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'name',
                    'username',
                    'email',
                    'roleTitle',
                    'department',
                    'avatarUrl',
                    'avatarColor',
                    'accentColor',
                    'presence',
                    'lastSeenLabel',
                    'bio',
                    'preferences' => [
                        'soundAlerts',
                        'desktopNotifications',
                        'theme',
                    ],
                    'sanctumToken',
                ],
            ]);

        $this->assertDatabaseHas('users', [
            'email' => 'sarah@emberchat.dev',
            'accent_color' => '#8B5CF6',
        ]);
    }

    public function test_registration_fails_with_invalid_data(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => '',
            'email' => 'not-an-email',
            'password' => 'short',
            'password_confirmation' => 'different',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_user_can_login_with_valid_credentials(): void
    {
        User::create([
            'slug' => 'u-sarah',
            'name' => 'Sarah Jenkins',
            'username' => 'sarah_jenkins',
            'email' => 'sarah@emberchat.dev',
            'password' => Hash::make('password123'),
            'role_title' => 'Lead Product Designer',
            'accent_color' => '#8B5CF6',
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'sarah@emberchat.dev',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.email', 'sarah@emberchat.dev')
            ->assertJsonPath('data.id', 'u-sarah')
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'sanctumToken',
                ],
            ]);
    }

    public function test_login_fails_with_invalid_credentials(): void
    {
        User::create([
            'slug' => 'u-sarah',
            'name' => 'Sarah Jenkins',
            'username' => 'sarah_jenkins',
            'email' => 'sarah@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'sarah@emberchat.dev',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_authenticated_user_can_fetch_profile(): void
    {
        $user = User::create([
            'slug' => 'me',
            'name' => 'Amirhossein Aliloo',
            'username' => 'amir_arch',
            'email' => 'amir@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $token = $user->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/user');

        $response->assertStatus(200)
            ->assertJsonPath('data.id', 'me')
            ->assertJsonPath('data.name', 'Amirhossein Aliloo');
    }

    public function test_user_can_logout(): void
    {
        $user = User::create([
            'slug' => 'me',
            'name' => 'Amirhossein Aliloo',
            'username' => 'amir_arch',
            'email' => 'amir@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $token = $user->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/logout');

        $response->assertStatus(200)
            ->assertJsonPath('message', 'Successfully logged out.');

        $this->assertCount(0, $user->fresh()->tokens);
    }

    public function test_user_directory_can_be_retrieved(): void
    {
        $user1 = User::create([
            'slug' => 'me',
            'name' => 'Amirhossein Aliloo',
            'username' => 'amir_arch',
            'email' => 'amir@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        User::create([
            'slug' => 'u-sarah',
            'name' => 'Sarah Jenkins',
            'username' => 'sarah_jenkins',
            'email' => 'sarah@emberchat.dev',
            'password' => Hash::make('password123'),
        ]);

        $token = $user1->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/users');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', 'u-sarah');
    }
}
