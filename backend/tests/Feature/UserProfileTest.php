<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UserProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_update_profile_and_preferences(): void
    {
        $user = User::create([
            'slug' => 'me',
            'name' => 'Amirhossein Aliloo',
            'username' => 'amir_arch',
            'email' => 'amir@emberchat.dev',
            'password' => Hash::make('password123'),
            'accent_color' => '#3B82F6',
            'bio' => 'Initial bio',
        ]);

        $token = $user->createToken('test')->plainTextToken;

        $payload = [
            'name' => 'Amirhossein Aliloo (Architect)',
            'bio' => 'Principal Realtime Systems Architect',
            'accentColor' => '#10B981',
            'preferences' => [
                'soundAlerts' => false,
                'desktopNotifications' => true,
                'theme' => 'dark',
            ],
        ];

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->putJson('/api/user/profile', $payload);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'Amirhossein Aliloo (Architect)')
            ->assertJsonPath('data.bio', 'Principal Realtime Systems Architect')
            ->assertJsonPath('data.accentColor', '#10B981')
            ->assertJsonPath('data.preferences.soundAlerts', false);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Amirhossein Aliloo (Architect)',
            'accent_color' => '#10B981',
            'sound_alerts' => 0,
        ]);
    }

    public function test_profile_update_validation_errors(): void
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
            ->putJson('/api/user/profile', [
                'name' => '',
                'accentColor' => '#invalid-color',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'accentColor']);
    }

    public function test_user_can_update_password(): void
    {
        $user = User::create([
            'slug' => 'me',
            'name' => 'Amirhossein Aliloo',
            'username' => 'amir_arch',
            'email' => 'amir@emberchat.dev',
            'password' => Hash::make('oldpassword123'),
        ]);

        $token = $user->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->putJson('/api/user/password', [
                'current_password' => 'oldpassword123',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('message', 'Password updated successfully.');

        $this->assertTrue(Hash::check('newpassword123', $user->fresh()->password));
    }

    public function test_password_update_fails_with_incorrect_current_password(): void
    {
        $user = User::create([
            'slug' => 'me',
            'name' => 'Amirhossein Aliloo',
            'username' => 'amir_arch',
            'email' => 'amir@emberchat.dev',
            'password' => Hash::make('oldpassword123'),
        ]);

        $token = $user->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->putJson('/api/user/password', [
                'current_password' => 'wrongpassword',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);
    }
}
