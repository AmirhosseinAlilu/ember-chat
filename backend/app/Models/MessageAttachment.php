<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MessageAttachment extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'message_id',
        'type',
        'name',
        'size_label',
        'url',
        'storage_path',
        'mime_type',
        'preview_svg_data_uri',
        'code_snippet',
        'duration_label',
    ];

    /**
     * Hide internal storage path from accidental array serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'storage_path',
    ];

    /**
     * Parent message relationship.
     */
    public function message(): BelongsTo
    {
        return $this->belongsTo(Message::class);
    }
}
