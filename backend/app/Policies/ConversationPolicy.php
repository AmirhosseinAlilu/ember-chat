<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\User;

class ConversationPolicy
{
    /**
     * Only active participants may view a conversation or its messages.
     */
    public function view(User $user, Conversation $conversation): bool
    {
        return $conversation->users()->where('users.id', $user->id)->exists();
    }

    /**
     * Group metadata updates require group type and active admin pivot role.
     */
    public function manageSettings(User $user, Conversation $conversation): bool
    {
        if ($conversation->type !== 'group') {
            return false;
        }

        $membership = $conversation->users()->where('users.id', $user->id)->first();
        return $membership !== null && $membership->pivot?->role === 'admin';
    }

    /**
     * Adding, removing, or changing roles of members requires active admin role.
     */
    public function manageMembers(User $user, Conversation $conversation): bool
    {
        return $this->manageSettings($user, $conversation);
    }

    /**
     * Deleting a group channel requires active admin role.
     */
    public function delete(User $user, Conversation $conversation): bool
    {
        return $this->manageSettings($user, $conversation);
    }
}
