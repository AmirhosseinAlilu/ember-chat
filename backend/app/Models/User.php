<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'slug',
        'name',
        'username',
        'email',
        'password',
        'role_title',
        'department',
        'bio',
        'avatar_url',
        'accent_color',
        'presence',
        'last_seen_at',
        'sound_alerts',
        'desktop_notifications',
        'theme',
        'is_bot',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_seen_at' => 'datetime',
            'password' => 'hashed',
            'sound_alerts' => 'boolean',
            'desktop_notifications' => 'boolean',
            'is_bot' => 'boolean',
        ];
    }

    /**
     * Conversations the user belongs to.
     */
    public function conversations(): BelongsToMany
    {
        return $this->belongsToMany(Conversation::class, 'conversation_user')
            ->withPivot(['role', 'is_pinned', 'is_archived', 'is_muted', 'last_read_at', 'joined_at'])
            ->withTimestamps();
    }

    /**
     * Messages authored by the user.
     */
    public function messages(): HasMany
    {
        return $this->hasMany(Message::class, 'user_id');
    }

    /**
     * Reactions added by the user.
     */
    public function reactions(): HasMany
    {
        return $this->hasMany(MessageReaction::class, 'user_id');
    }

    /**
     * Get 2-character uppercase initials.
     */
    public function getInitialsAttribute(): string
    {
        $name = preg_replace('/\([^)]*\)/u', '', $this->name ?? '');
        $parts = preg_split('/\s+/u', trim($name), -1, PREG_SPLIT_NO_EMPTY);
        if (empty($parts)) {
            return 'EC';
        }
        if (count($parts) === 1) {
            return mb_strtoupper(mb_substr($parts[0], 0, 2, 'UTF-8'), 'UTF-8');
        }

        return mb_strtoupper(
            mb_substr($parts[0], 0, 1, 'UTF-8') . mb_substr($parts[1], 0, 1, 'UTF-8'),
            'UTF-8'
        );
    }

    /**
     * Get human-readable last seen label.
     */
    public function getLastSeenLabelAttribute(): string
    {
        if ($this->presence === 'online') {
            return 'Online';
        }
        if ($this->presence === 'away') {
            return 'Away';
        }
        if ($this->presence === 'busy') {
            return 'Busy';
        }
        if ($this->last_seen_at) {
            $diffMinutes = (int) $this->last_seen_at->diffInMinutes();
            if ($diffMinutes < 60) {
                return 'Last seen ' . max(1, $diffMinutes) . 'm ago';
            }
            $diffHours = (int) $this->last_seen_at->diffInHours();
            if ($diffHours < 24) {
                return 'Last seen ' . $diffHours . 'h ago';
            }
            return 'Last seen yesterday';
        }

        return 'Offline';
    }

    /**
     * Identifier string (slug preferred, fallback to string id).
     */
    public function getIdentifierAttribute(): string
    {
        return (string) ($this->slug ?? $this->id);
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
