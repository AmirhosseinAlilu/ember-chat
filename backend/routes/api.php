<?php

use App\Http\Controllers\Api\AttachmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ConversationController;
use App\Http\Controllers\Api\EmailVerificationController;
use App\Http\Controllers\Api\GroupController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\PasswordResetController;
use App\Http\Controllers\Api\UserProfileController;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Public Authentication & Password Recovery (Rate-Limited)
Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [PasswordResetController::class, 'sendResetLink']);
    Route::post('/reset-password', [PasswordResetController::class, 'reset']);
    Route::get('/email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
        ->middleware('signed')
        ->name('verification.verify');
});

// Broadcasting auth endpoint for Laravel Echo: POST /api/broadcasting/auth
Broadcast::routes(['middleware' => ['auth:sanctum', 'throttle:api']]);

// Protected Routes (auth:sanctum + throttle:api)
Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    // Auth & Directory
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/email/verification-notification', [EmailVerificationController::class, 'resend'])
        ->middleware('throttle:auth');
    Route::get('/user', [AuthController::class, 'me']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/users', [AuthController::class, 'index']);

    // User Profile & Password
    Route::put('/user/profile', [UserProfileController::class, 'updateProfile']);
    Route::put('/user/password', [UserProfileController::class, 'updatePassword']);

    // Conversations
    Route::get('/conversations', [ConversationController::class, 'index']);
    Route::post('/conversations', [ConversationController::class, 'store']);
    Route::get('/conversations/{conversation}', [ConversationController::class, 'show']);
    Route::patch('/conversations/{conversation}/pin', [ConversationController::class, 'togglePin']);
    Route::patch('/conversations/{conversation}/archive', [ConversationController::class, 'toggleArchive']);

    // Messages & Secure Attachments
    Route::get('/conversations/{conversation}/messages', [MessageController::class, 'index']);
    Route::post('/conversations/{conversation}/messages', [MessageController::class, 'store'])
        ->middleware('throttle:messages');
    Route::post('/conversations/{conversation}/attachments', [AttachmentController::class, 'store'])
        ->middleware('throttle:messages');
    Route::get('/attachments/{attachment}/download', [AttachmentController::class, 'download']);
    Route::post('/conversations/{conversation}/read', [MessageController::class, 'markAsRead']);
    Route::post('/messages/{message}/reactions', [MessageController::class, 'toggleReaction']);

    // Group Management
    Route::get('/groups/{conversation}', [GroupController::class, 'show']);
    Route::put('/groups/{conversation}', [GroupController::class, 'update']);
    Route::post('/groups/{conversation}/members', [GroupController::class, 'addMembers']);
    Route::patch('/groups/{conversation}/members/{member}', [GroupController::class, 'updateMemberRole']);
    Route::delete('/groups/{conversation}/members/{member}', [GroupController::class, 'removeMember']);
    Route::delete('/groups/{conversation}/leave', [GroupController::class, 'leave']);
    Route::delete('/groups/{conversation}', [GroupController::class, 'destroy']);
});
