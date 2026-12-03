<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Conversation extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'slug',
        'type',
        'title',
        'subtitle',
        'avatar_url',
        'accent_color',
        'created_by',
        'last_message_id',
    ];

    /**
     * Relationship to participants.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'conversation_user')
            ->withPivot(['role', 'is_pinned', 'is_archived', 'is_muted', 'last_read_at', 'joined_at'])
            ->withTimestamps();
    }

    /**
     * Relationship to messages.
     */
    public function messages(): HasMany
    {
        return $this->hasMany(Message::class);
    }

    /**
     * Relationship to the last message.
     */
    public function lastMessage(): BelongsTo
    {
        return $this->belongsTo(Message::class, 'last_message_id');
    }

    /**
     * Relationship to creator.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get identifier string (slug or string id).
     */
    public function getIdentifierAttribute(): string
    {
        return (string) ($this->slug ?? $this->id);
    }

    /**
     * Channel name for Laravel Echo / Reverb.
     */
    public function getReverbChannelAttribute(): string
    {
        return 'presence-chat.' . ($this->slug ?? $this->id);
    }

    /**
     * Resolve other peer in a private chat.
     */
    public function getPeerFor(?User $viewer): ?User
    {
        if (!$viewer) {
            return $this->users->first();
        }
        return $this->users->firstWhere('id', '!==', $viewer->id) ?? $this->users->first();
    }

    /**
     * Resolved title for a specific viewer.
     */
    public function titleFor(?User $viewer): string
    {
        if ($this->type === 'group' || !empty($this->title)) {
            return $this->title ?? 'Untitled Group';
        }
        $peer = $this->getPeerFor($viewer);
        return $peer?->name ?? 'Direct Message';
    }

    /**
     * Resolved subtitle for a specific viewer.
     */
    public function subtitleFor(?User $viewer): string
    {
        if ($this->type === 'group') {
            if (!empty($this->subtitle)) {
                return $this->subtitle;
            }
            $count = $this->users->count();
            return $count . ($count === 1 ? ' member' : ' members');
        }
        $peer = $this->getPeerFor($viewer);
        return $peer?->role_title ?? $this->subtitle ?? '';
    }

    /**
     * Resolved avatar URL for a specific viewer.
     */
    public function avatarUrlFor(?User $viewer): string
    {
        if ($this->type === 'group') {
            return $this->avatar_url ?? '';
        }
        $peer = $this->getPeerFor($viewer);
        return $peer?->avatar_url ?? $this->avatar_url ?? '';
    }

    /**
     * Calculate unread count for a specific user.
     */
    public function unreadCountFor(?User $viewer): int
    {
        if (!$viewer) {
            return 0;
        }

        $membership = $this->users->firstWhere('id', $viewer->id);
        $lastReadAt = $membership?->pivot?->last_read_at;

        $query = $this->messages()->where('user_id', '!=', $viewer->id);

        if ($lastReadAt) {
            $query->where('created_at', '>', $lastReadAt);
        }

        return (int) $query->count();
    }

    /**
     * Route model binding lookup by slug or id.
     */
    public function resolveRouteBinding($value, $field = null)
    {
        return $this->where('slug', $value)
            ->orWhere('id', is_numeric($value) ? (int) $value : 0)
            ->firstOrFail();
    }
}
