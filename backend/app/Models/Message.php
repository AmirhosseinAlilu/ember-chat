<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Message extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'temp_id',
        'conversation_id',
        'user_id',
        'reply_to_id',
        'content',
        'status',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
            'deleted_at' => 'datetime',
        ];
    }

    /**
     * Conversation that owns this message.
     */
    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    /**
     * User / Sender of this message.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Sender alias.
     */
    public function sender(): BelongsTo
    {
        return $this->user();
    }

    /**
     * Message being replied to.
     */
    public function replyTo(): BelongsTo
    {
        return $this->belongsTo(Message::class, 'reply_to_id')->withTrashed();
    }

    /**
     * Replies to this message.
     */
    public function replies(): HasMany
    {
        return $this->hasMany(Message::class, 'reply_to_id');
    }

    /**
     * Attachments on this message.
     */
    public function attachments(): HasMany
    {
        return $this->hasMany(MessageAttachment::class);
    }

    /**
     * Emoji reactions on this message.
     */
    public function reactions(): HasMany
    {
        return $this->hasMany(MessageReaction::class);
    }

    /**
     * Format time as HH:MM.
     */
    public function getTimeLabelAttribute(): string
    {
        $dt = $this->created_at ?? now();
        return $dt->format('H:i');
    }

    /**
     * Format date in international short format (e.g. Nov 14, 2026).
     */
    public static function formatDisplayDate(Carbon $date): string
    {
        return $date->format('M j, Y');
    }

    /**
     * Format date group label ('Today', 'Yesterday', or formatted date).
     */
    public function getDateGroupLabelAttribute(): string
    {
        $created = $this->created_at ?? now();
        $today = now()->startOfDay();
        $msgDate = $created->copy()->startOfDay();

        if ($msgDate->equalTo($today)) {
            return 'Today';
        }
        if ($msgDate->equalTo($today->copy()->subDay())) {
            return 'Yesterday';
        }

        return self::formatDisplayDate($created);
    }
}
