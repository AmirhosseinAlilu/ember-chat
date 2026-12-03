<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\SecurityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Handle user registration.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:70'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'avatarPresetId' => ['nullable', 'string'],
        ], [
            'name.required' => 'Full name is required.',
            'name.min' => 'Full name must be at least 2 characters.',
            'email.required' => 'Email address is required.',
            'email.email' => 'Please enter a valid email address.',
            'email.unique' => 'This email address is already registered.',
            'password.required' => 'Password is required.',
            'password.min' => 'Password must be at least 8 characters.',
            'password.confirmed' => 'Password confirmation does not match.',
        ]);

        $username = Str::slug($validated['name'], '_');
        if (User::where('username', $username)->exists() || empty($username)) {
            $username = 'user_' . Str::random(8);
        }

        $presetColors = [
            'preset-indigo' => '#6366F1',
            'preset-blue' => '#3B82F6',
            'preset-emerald' => '#10B981',
            'preset-amber' => '#F59E0B',
            'preset-violet' => '#8B5CF6',
            'preset-crimson' => '#F43F5E',
            'preset-slate' => '#94A3B8',
        ];
        $accentColor = $presetColors[$request->input('avatarPresetId')] ?? '#3B82F6';

        $user = User::create([
            'slug' => 'u-' . Str::slug(explode(' ', $validated['name'])[0]) . '-' . Str::random(4),
            'name' => trim($validated['name']),
            'username' => $username,
            'email' => strtolower(trim($validated['email'])),
            'password' => Hash::make($validated['password']),
            'role_title' => 'Software Engineer · EmberChat Member',
            'department' => 'Software Engineering',
            'bio' => 'Full-stack React & Laravel engineer',
            'accent_color' => $accentColor,
            'presence' => 'online',
            'sound_alerts' => true,
            'desktop_notifications' => true,
            'theme' => 'dark',
            'is_bot' => false,
        ]);

        $token = $user->createToken('auth-token')->plainTextToken;
        $user->sanctum_token = $token;

        try {
            $user->sendEmailVerificationNotification();
        } catch (\Throwable $e) {
            SecurityLogger::event('mail.error', [
                'error' => SecurityLogger::safeExceptionMessage($e),
            ], $request);
        }

        SecurityLogger::event('auth.register', ['target_user_id' => $user->id], $request);

        return (new UserResource($user))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Handle user login.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ], [
            'email.required' => 'Email address is required.',
            'email.email' => 'Please enter a valid email address.',
            'password.required' => 'Password is required.',
        ]);

        $normalizedEmail = strtolower(trim($validated['email']));
        $user = User::where('email', $normalizedEmail)->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            SecurityLogger::event('auth.login_failed', [
                'email_hash' => hash('sha256', $normalizedEmail),
            ], $request);

            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        $user->update([
            'presence' => 'online',
            'last_seen_at' => now(),
        ]);

        $token = $user->createToken('auth-token')->plainTextToken;
        $user->sanctum_token = $token;

        SecurityLogger::event('auth.login_success', ['target_user_id' => $user->id], $request);

        return (new UserResource($user))->response();
    }

    /**
     * Handle user logout.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user) {
            $user->currentAccessToken()?->delete();
            $user->update([
                'presence' => 'offline',
                'last_seen_at' => now(),
            ]);
            SecurityLogger::event('auth.logout', ['target_user_id' => $user->id], $request);
        }

        return response()->json([
            'message' => 'Successfully logged out.',
        ]);
    }

    /**
     * Return currently authenticated user.
     */
    public function me(Request $request): JsonResponse
    {
        return (new UserResource($request->user()))->response();
    }

    /**
     * Return paginated user directory for mentions and group invites without exposing emails.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $currentUserId = $request->user()?->id;
        $query = User::query();

        if ($currentUserId) {
            $query->where('id', '!=', $currentUserId);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_substr($search, 0, 80));
            $query->where(function ($q) use ($escaped) {
                $q->where('name', 'like', "%{$escaped}%")
                    ->orWhere('username', 'like', "%{$escaped}%");
            });
        }

        $perPage = max(1, min((int) $request->query('per_page', 25), 50));
        $users = $query->orderBy('name')->paginate($perPage);

        return UserResource::collection($users);
    }
}
