<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    protected function createUser(string $slug, string $name, string $email): User
    {
        return User::create([
            'slug' => $slug,
            'name' => $name,
            'username' => str_replace('-', '_', $slug),
            'email' => $email,
            'password' => Hash::make('Password123!'),
        ]);
    }

    public function test_cross_conversation_reply_to_idor_is_rejected(): void
    {
        $alice = $this->createUser('u-alice', 'Alice Morgan', 'alice@emberchat.dev');
        $bob = $this->createUser('u-bob', 'Bob Reed', 'bob@emberchat.dev');
        $mallory = $this->createUser('u-mallory', 'Mallory Quinn', 'mallory@emberchat.dev');

        $privateConv = Conversation::create(['slug' => 'conv-secret', 'type' => 'private', 'created_by' => $alice->id]);
        $privateConv->users()->attach([
            $alice->id => ['role' => 'admin', 'joined_at' => now()],
            $bob->id => ['role' => 'member', 'joined_at' => now()],
        ]);

        $secretMessage = Message::create([
            'conversation_id' => $privateConv->id,
            'user_id' => $alice->id,
            'content' => 'Confidential API rollout password',
            'status' => 'sent',
        ]);

        $attackerConv = Conversation::create(['slug' => 'conv-attacker', 'type' => 'private', 'created_by' => $mallory->id]);
        $attackerConv->users()->attach([
            $mallory->id => ['role' => 'admin', 'joined_at' => now()],
            $bob->id => ['role' => 'member', 'joined_at' => now()],
        ]);

        $malloryToken = $mallory->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$malloryToken}")
            ->postJson("/api/conversations/{$attackerConv->slug}/messages", [
                'content' => 'Trying to quote foreign secret',
                'replyToId' => $secretMessage->id,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['replyToId']);

        $this->assertStringNotContainsString('Confidential API rollout password', $response->getContent());
    }

    public function test_unsafe_attachment_and_group_avatar_urls_are_rejected(): void
    {
        $owner = $this->createUser('u-owner', 'Owner User', 'owner@emberchat.dev');
        $peer = $this->createUser('u-peer', 'Peer User', 'peer@emberchat.dev');

        $group = Conversation::create([
            'slug' => 'conv-sec-group',
            'type' => 'group',
            'title' => 'Security Guild',
            'subtitle' => 'AppSec discussion',
            'created_by' => $owner->id,
        ]);
        $group->users()->attach([
            $owner->id => ['role' => 'admin', 'joined_at' => now()],
            $peer->id => ['role' => 'member', 'joined_at' => now()],
        ]);

        $token = $owner->createToken('test')->plainTextToken;

        $msgRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/conversations/{$group->slug}/messages", [
                'content' => 'Malicious attachment link',
                'attachments' => [[
                    'type' => 'image',
                    'name' => 'xss.png',
                    'url' => 'javascript:alert(1)',
                ]],
            ]);
        $msgRes->assertStatus(422)->assertJsonValidationErrors(['attachments.0.url']);

        $svgRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/conversations/{$group->slug}/messages", [
                'content' => 'Untrusted SVG data URI',
                'attachments' => [[
                    'type' => 'image',
                    'name' => 'xss.svg',
                    'url' => 'data:image/svg+xml,<svg onload=alert(1)>',
                ]],
            ]);
        $svgRes->assertStatus(422)->assertJsonValidationErrors(['attachments.0.url']);

        $grpRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->putJson("/api/groups/{$group->slug}", [
                'name' => 'Security Guild',
                'description' => 'Updated description',
                'avatarUrl' => 'javascript:alert(1)',
            ]);
        $grpRes->assertStatus(422)->assertJsonValidationErrors(['avatarUrl']);
    }

    public function test_non_admin_cannot_add_members_and_creator_cannot_be_removed(): void
    {
        $creator = $this->createUser('u-creator', 'Creator Admin', 'creator@emberchat.dev');
        $coAdmin = $this->createUser('u-coadmin', 'Secondary Admin', 'coadmin@emberchat.dev');
        $member = $this->createUser('u-member', 'Regular Member', 'member@emberchat.dev');
        $outsider = $this->createUser('u-outsider', 'Outsider Candidate', 'outsider@emberchat.dev');

        $group = Conversation::create([
            'slug' => 'conv-rbac',
            'type' => 'group',
            'title' => 'RBAC Group',
            'subtitle' => 'Access checks',
            'created_by' => $creator->id,
        ]);
        $group->users()->attach([
            $creator->id => ['role' => 'admin', 'joined_at' => now()],
            $coAdmin->id => ['role' => 'admin', 'joined_at' => now()],
            $member->id => ['role' => 'member', 'joined_at' => now()],
        ]);

        $memberToken = $member->createToken('test')->plainTextToken;
        $coAdminToken = $coAdmin->createToken('test')->plainTextToken;

        // Regular member cannot invite outsiders
        $this->withHeader('Authorization', "Bearer {$memberToken}")
            ->postJson("/api/groups/{$group->slug}/members", ['userIds' => ['u-outsider']])
            ->assertStatus(403);

        // Co-admin cannot remove or demote group creator
        $this->withHeader('Authorization', "Bearer {$coAdminToken}")
            ->deleteJson("/api/groups/{$group->slug}/members/{$creator->slug}")
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$coAdminToken}")
            ->patchJson("/api/groups/{$group->slug}/members/{$creator->slug}", ['newRole' => 'member'])
            ->assertStatus(403);
    }

    public function test_user_directory_and_group_metadata_do_not_expose_other_users_emails(): void
    {
        $me = $this->createUser('me', 'Current User', 'me@emberchat.dev');
        $peer = $this->createUser('u-peer', 'Peer User', 'private-peer@emberchat.dev');

        $group = Conversation::create([
            'slug' => 'conv-privacy',
            'type' => 'group',
            'title' => 'Privacy Test',
            'subtitle' => 'Email masking',
            'created_by' => $me->id,
        ]);
        $group->users()->attach([
            $me->id => ['role' => 'admin', 'joined_at' => now()],
            $peer->id => ['role' => 'member', 'joined_at' => now()],
        ]);

        $token = $me->createToken('test')->plainTextToken;

        $dirRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/users');
        $dirRes->assertStatus(200);
        $this->assertArrayNotHasKey('email', $dirRes->json('data.0'));

        $grpRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/groups/{$group->slug}");
        $grpRes->assertStatus(200);
        $members = collect($grpRes->json('data.members'));
        $selfEntry = $members->firstWhere('id', 'me');
        $peerEntry = $members->firstWhere('id', 'u-peer');

        $this->assertEquals('me@emberchat.dev', $selfEntry['email']);
        $this->assertArrayNotHasKey('email', $peerEntry);
    }

    public function test_password_change_revokes_all_sanctum_tokens(): void
    {
        $user = $this->createUser('u-sec', 'Token User', 'tokens@emberchat.dev');
        $token1 = $user->createToken('device-1')->plainTextToken;
        $token2 = $user->createToken('device-2')->plainTextToken;

        $this->assertCount(2, $user->tokens);

        $this->withHeader('Authorization', "Bearer {$token1}")
            ->putJson('/api/user/password', [
                'current_password' => 'Password123!',
                'password' => 'NewStrongPass99!',
                'password_confirmation' => 'NewStrongPass99!',
            ])
            ->assertStatus(200);

        $this->assertCount(0, $user->fresh()->tokens);

        // Reset resolved Sanctum guard cache to verify HTTP 401 with revoked token
        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$token2}")
            ->getJson('/api/user')
            ->assertStatus(401);
    }

    public function test_login_rate_limiter_triggers_429_after_repeated_failures(): void
    {
        $this->createUser('u-rate', 'Rate User', 'rate@emberchat.dev');

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', [
                'email' => 'rate@emberchat.dev',
                'password' => 'wrong-password',
            ])->assertStatus(422);
        }

        $this->postJson('/api/login', [
            'email' => 'rate@emberchat.dev',
            'password' => 'wrong-password',
        ])->assertStatus(429);
    }

    public function test_forgot_password_endpoint_returns_generic_non_enumerating_response(): void
    {
        $user = $this->createUser('u-reset', 'Reset User', 'exists@emberchat.dev');
        $staleToken = $user->createToken('stale-device')->plainTextToken;

        $resExisting = $this->postJson('/api/forgot-password', ['email' => 'exists@emberchat.dev']);
        $resMissing = $this->postJson('/api/forgot-password', ['email' => 'nobody@emberchat.dev']);

        $resExisting->assertStatus(200);
        $resMissing->assertStatus(200);
        $this->assertEquals($resExisting->json('message'), $resMissing->json('message'));

        $resetToken = Password::createToken($user);
        $this->postJson('/api/reset-password', [
            'token' => $resetToken,
            'email' => 'exists@emberchat.dev',
            'password' => 'ResetPass2026!',
            'password_confirmation' => 'ResetPass2026!',
        ])->assertStatus(200);

        $this->assertTrue(Hash::check('ResetPass2026!', $user->fresh()->password));
        $this->assertCount(0, $user->fresh()->tokens);

        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$staleToken}")
            ->getJson('/api/user')
            ->assertStatus(401);
    }

    public function test_secure_attachment_upload_and_authorized_download(): void
    {
        Storage::fake('local');

        $member = $this->createUser('u-mem', 'Member', 'mem@emberchat.dev');
        $outsider = $this->createUser('u-out', 'Outsider', 'out@emberchat.dev');

        $conv = Conversation::create(['slug' => 'conv-upload', 'type' => 'private', 'created_by' => $member->id]);
        $conv->users()->attach([$member->id => ['role' => 'admin', 'joined_at' => now()]]);

        $memberToken = $member->createToken('test')->plainTextToken;
        $outsiderToken = $outsider->createToken('test')->plainTextToken;

        // Disallow dangerous PHP or SVG uploads
        $this->withHeader('Authorization', "Bearer {$memberToken}")
            ->postJson("/api/conversations/{$conv->slug}/attachments", [
                'file' => UploadedFile::fake()->create('shell.php', 12, 'application/x-php'),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file']);

        $this->withHeader('Authorization', "Bearer {$memberToken}")
            ->postJson("/api/conversations/{$conv->slug}/attachments", [
                'file' => UploadedFile::fake()->create('xss.svg', 12, 'image/svg+xml'),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file']);

        // Allow safe PNG image upload
        $uploadRes = $this->withHeader('Authorization', "Bearer {$memberToken}")
            ->post("/api/conversations/{$conv->slug}/attachments", [
                'file' => UploadedFile::fake()->image('diagram.png', 100, 100),
                'content' => 'Uploaded diagram',
            ], ['Accept' => 'application/json']);

        $uploadRes->assertStatus(201)
            ->assertJsonPath('data.attachments.0.type', 'image');

        $downloadUrl = $uploadRes->json('data.attachments.0.url');
        $this->assertStringStartsWith('/api/attachments/', $downloadUrl);

        // Outsider cannot download private attachment
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$outsiderToken}")
            ->get($downloadUrl, ['Accept' => 'application/json'])
            ->assertStatus(403);

        // Participant can download securely with nosniff header
        $this->app['auth']->forgetGuards();
        $dlRes = $this->withHeader('Authorization', "Bearer {$memberToken}")
            ->get($downloadUrl);
        $dlRes->assertStatus(200)
            ->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_security_headers_and_self_dm_prevention_and_backup_command(): void
    {
        Storage::fake('local');

        $user = $this->createUser('u-self', 'Self User', 'self@emberchat.dev');
        $token = $user->createToken('test')->plainTextToken;

        $selfDmRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/conversations', [
                'type' => 'private',
                'userId' => 'u-self',
            ]);

        $selfDmRes->assertStatus(422)
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'no-referrer');

        $this->artisan('app:backup-db --keep=2')->assertExitCode(0);
        $backups = Storage::disk('local')->files('backups');
        $this->assertCount(1, $backups);

        $decoded = json_decode(gzdecode(Storage::disk('local')->get($backups[0])), true);
        $this->assertArrayHasKey('tables', $decoded);
        $this->assertSame([], $decoded['tables']['personal_access_tokens']);
    }

    public function test_email_verification_signed_url_and_resend(): void
    {
        Notification::fake();

        $user = $this->createUser('u-verify', 'Verify User', 'verify@emberchat.dev');
        $user->forceFill(['email_verified_at' => null])->save();
        $token = $user->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/email/verification-notification')
            ->assertOk()
            ->assertJson(['verified' => false]);

        $this->getJson("/api/email/verify/{$user->id}/invalidhash?signature=bad")
            ->assertStatus(403);

        $badHashSignedUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(30),
            ['id' => $user->id, 'hash' => sha1('other@emberchat.dev')]
        );
        $this->getJson($badHashSignedUrl)->assertStatus(403);

        $validSignedUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(30),
            ['id' => $user->id, 'hash' => sha1($user->getEmailForVerification())]
        );
        $this->getJson($validSignedUrl)
            ->assertOk()
            ->assertJson(['verified' => true]);

        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }

    public function test_encrypted_offsite_backup_encrypts_payload_on_s3_disk(): void
    {
        Storage::fake('s3');

        $this->createUser('u-backup-enc', 'Encrypted Backup', 'enc@emberchat.dev');

        $this->artisan('app:backup-db --disk=s3 --encrypt --keep=2')->assertExitCode(0);
        $backups = Storage::disk('s3')->files('backups');
        $this->assertCount(1, $backups);
        $this->assertStringEndsWith('.json.gz.enc', $backups[0]);

        $cipherText = Storage::disk('s3')->get($backups[0]);
        $this->assertFalse(@gzdecode($cipherText));
        $this->assertNull(json_decode($cipherText, true));

        $decryptedGz = base64_decode(Crypt::decryptString($cipherText), true);
        $this->assertNotFalse($decryptedGz);

        $decoded = json_decode(gzdecode($decryptedGz), true);
        $this->assertIsArray($decoded);
        $this->assertArrayHasKey('tables', $decoded);
        $this->assertNotEmpty($decoded['tables']['users']);
        $this->assertSame([], $decoded['tables']['personal_access_tokens']);
    }
}
