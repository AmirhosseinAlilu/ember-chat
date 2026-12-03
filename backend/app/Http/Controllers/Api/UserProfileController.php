<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Services\SecurityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserProfileController extends Controller
{
    /**
     * Update authenticated user profile details and preferences.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:70'],
            'bio' => ['nullable', 'string', 'max:160'],
            'accentColor' => ['required', 'string', 'in:#3B82F6,#10B981,#F59E0B,#8B5CF6,#F43F5E,#6366F1,#94A3B8'],
            'preferences' => ['nullable', 'array'],
            'preferences.soundAlerts' => ['nullable', 'boolean'],
            'preferences.desktopNotifications' => ['nullable', 'boolean'],
            'preferences.theme' => ['nullable', 'string', 'in:dark,light'],
        ], [
            'name.required' => 'Full name is required.',
            'name.min' => 'Full name must be at least 2 characters.',
            'bio.max' => 'Bio must not exceed 160 characters.',
            'accentColor.required' => 'Accent color selection is required.',
            'accentColor.in' => 'The selected accent color is invalid.',
        ]);

        $user->name = trim($validated['name']);
        if (array_key_exists('bio', $validated)) {
            $user->bio = trim($validated['bio'] ?? '');
        }
        $user->accent_color = $validated['accentColor'];

        if (!empty($validated['preferences'])) {
            if (isset($validated['preferences']['soundAlerts'])) {
                $user->sound_alerts = (bool) $validated['preferences']['soundAlerts'];
            }
            if (isset($validated['preferences']['desktopNotifications'])) {
                $user->desktop_notifications = (bool) $validated['preferences']['desktopNotifications'];
            }
            if (isset($validated['preferences']['theme'])) {
                $user->theme = $validated['preferences']['theme'];
            }
        }

        $user->save();

        SecurityLogger::event('profile.updated', [], $request);

        return (new UserResource($user))->response();
    }

    /**
     * Update user password and revoke all active Sanctum API tokens.
     */
    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'string', 'min:8', 'confirmed', 'different:current_password'],
        ], [
            'current_password.required' => 'Current password is required.',
            'current_password.current_password' => 'The provided current password does not match our records.',
            'password.required' => 'New password is required.',
            'password.min' => 'New password must be at least 8 characters.',
            'password.confirmed' => 'New password confirmation does not match.',
            'password.different' => 'New password must be different from your current password.',
        ]);

        $user->password = Hash::make($validated['password']);
        $user->save();

        // Invalidate all issued tokens so stolen tokens cannot persist after a password change
        $user->tokens()->delete();

        SecurityLogger::event('auth.password_updated', [], $request);

        return response()->json([
            'message' => 'Password updated successfully.',
        ]);
    }
}
