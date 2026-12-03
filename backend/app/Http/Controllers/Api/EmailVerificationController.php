<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\SecurityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EmailVerificationController extends Controller
{
    /**
     * Verify a user's email address via Laravel's temporary signed verification URL.
     */
    public function verify(Request $request, string $id, string $hash): JsonResponse
    {
        $user = User::findOrFail($id);

        if (!hash_equals(sha1($user->getEmailForVerification()), (string) $hash)) {
            SecurityLogger::denied('auth.email_verify', ['target_user_id' => $user->id], $request);
            return response()->json(['message' => 'Invalid or corrupted verification link.'], 403);
        }

        if (!$user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            SecurityLogger::event('auth.email_verified', ['target_user_id' => $user->id], $request);
        }

        return response()->json([
            'verified' => true,
            'message' => 'Email address verified successfully.',
        ]);
    }

    /**
     * Re-send an email verification notification for the currently authenticated user.
     */
    public function resend(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'verified' => true,
                'message' => 'Your email address is already verified.',
            ]);
        }

        try {
            $user->sendEmailVerificationNotification();
        } catch (\Throwable $e) {
            SecurityLogger::event('mail.error', [
                'error' => SecurityLogger::safeExceptionMessage($e),
            ], $request);
        }

        SecurityLogger::event('auth.verification_sent', [], $request);

        return response()->json([
            'verified' => false,
            'message' => 'Verification link dispatched to your email address.',
        ]);
    }
}
