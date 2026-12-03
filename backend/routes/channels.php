<?php

use App\Models\Conversation;
use App\Services\SecurityLogger;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    $allowed = (int) $user->id === (int) $id;
    if (!$allowed) {
        SecurityLogger::denied('broadcast.user_channel', ['target_user_id' => $id]);
    }
    return $allowed;
}, ['guards' => ['sanctum', 'web']]);

Broadcast::channel('chat.{conversationId}', function ($user, $conversationId) {
    $conversation = Conversation::where('slug', $conversationId)
        ->orWhere('id', is_numeric($conversationId) ? (int) $conversationId : 0)
        ->first();

    if (!$conversation) {
        return false;
    }

    $isMember = $conversation->users()->where('users.id', $user->id)->exists();
    if (!$isMember) {
        SecurityLogger::denied('broadcast.chat_channel', ['conversation_id' => $conversation->id]);
        return false;
    }

    return [
        'id' => (string) ($user->slug ?? $user->id),
        'name' => $user->name,
        'username' => $user->username,
        'roleTitle' => $user->role_title ?? 'Full-Stack Engineer',
        'department' => $user->department,
        'avatarUrl' => $user->avatar_url ?? '',
        'avatarColor' => $user->accent_color ?? '#3B82F6',
        'presence' => 'online',
        'lastSeenLabel' => 'Online',
        'bio' => $user->bio ?? '',
    ];
}, ['guards' => ['sanctum', 'web']]);
