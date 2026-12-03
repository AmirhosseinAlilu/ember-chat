<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class MessageResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currentUserId = $request->user()?->id;

        $reactionsList = [];
        if ($this->relationLoaded('reactions')) {
            $grouped = $this->reactions->groupBy('emoji');
            foreach ($grouped as $emoji => $items) {
                $reactedByMe = $currentUserId ? $items->contains('user_id', $currentUserId) : false;
                $userNames = $items->map(function ($r) {
                    return $r->user?->name ?? 'User';
                })->filter()->values()->all();

                $reactionsList[] = [
                    'emoji' => (string) $emoji,
                    'count' => $items->count(),
                    'reactedByMe' => $reactedByMe,
                    'users' => $userNames,
                ];
            }
        }

        $replyToData = null;
        if (
            $this->relationLoaded('replyTo') &&
            $this->replyTo &&
            (int) $this->replyTo->conversation_id === (int) $this->conversation_id
        ) {
            $replyToData = [
                'messageId' => (string) $this->replyTo->id,
                'senderId' => (string) ($this->replyTo->user?->slug ?? $this->replyTo->user_id),
                'senderName' => $this->replyTo->user?->name ?? 'User',
                'excerpt' => $this->replyTo->trashed()
                    ? '[Deleted message]'
                    : Str::limit($this->replyTo->content ?? '', 80),
            ];
        }

        return [
            'id' => (string) $this->id,
            'tempId' => $this->temp_id,
            'conversationId' => (string) ($this->conversation?->slug ?? $this->conversation_id),
            'senderId' => (string) ($this->user?->slug ?? $this->user_id),
            'content' => $this->content ?? '',
            'createdAtIso' => $this->created_at?->toISOString() ?? now()->toISOString(),
            'timeLabel' => $this->time_label,
            'dateGroupLabel' => $this->date_group_label,
            'status' => $this->status ?? 'sent',
            'attachments' => MessageAttachmentResource::collection($this->whenLoaded('attachments')),
            'replyTo' => $replyToData,
            'reactions' => $reactionsList,
        ];
    }
}
