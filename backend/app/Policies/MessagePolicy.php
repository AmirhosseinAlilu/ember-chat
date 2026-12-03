<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;

class MessagePolicy
{
    /**
     * Only participants may view messages within a conversation.
     */
    public function viewAnyInConversation(User $user, Conversation $conversation): bool
    {
        return $conversation->users()->where('users.id', $user->id)->exists();
    }

    /**
     * Only participants may send messages or upload attachments to a conversation.
     */
    public function createInConversation(User $user, Conversation $conversation): bool
    {
        return $conversation->users()->where('users.id', $user->id)->exists();
    }

    /**
     * Only participants of the message's conversation may react to it.
     */
    public function react(User $user, Message $message): bool
    {
        return $message->conversation
            ? $message->conversation->users()->where('users.id', $user->id)->exists()
            : false;
    }
}
