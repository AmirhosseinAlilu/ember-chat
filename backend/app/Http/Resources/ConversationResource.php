<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ConversationResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $viewer = $request->user();
        $membership = null;

        if ($viewer && $this->relationLoaded('users')) {
            $membership = $this->users->firstWhere('id', $viewer->id);
        }

        $title = $this->titleFor($viewer);
        $lastMsg = $this->relationLoaded('lastMessage') ? $this->lastMessage : null;

        $lastMessagePreview = '';
        if ($lastMsg) {
            $content = $lastMsg->content ?? '';
            if (empty($content) && $lastMsg->relationLoaded('attachments') && $lastMsg->attachments->isNotEmpty()) {
                $content = $lastMsg->attachments->first()->name ?? 'File attachment';
            }

            if ($viewer && $lastMsg->user_id === $viewer->id) {
                $lastMessagePreview = 'You: ' . $content;
            } elseif ($this->type === 'group' && $lastMsg->user) {
                $firstName = explode(' ', trim($lastMsg->user->name ?? 'User'))[0];
                $lastMessagePreview = $firstName . ': ' . $content;
            } else {
                $lastMessagePreview = $content;
            }
        }

        $fallbackInitials = 'CH';
        $words = preg_split('/\s+/u', trim($title), -1, PREG_SPLIT_NO_EMPTY);
        if (!empty($words)) {
            $fallbackInitials = mb_strtoupper(
                count($words) >= 2
                    ? mb_substr($words[0], 0, 1, 'UTF-8') . mb_substr($words[1], 0, 1, 'UTF-8')
                    : mb_substr($words[0], 0, 2, 'UTF-8'),
                'UTF-8'
            );
        }

        return [
            'id' => (string) ($this->slug ?? $this->id),
            'type' => $this->type,
            'title' => $title,
            'subtitle' => $this->subtitleFor($viewer),
            'avatarUrl' => $this->avatarUrlFor($viewer),
            'avatarFallback' => $fallbackInitials,
            'participants' => UserResource::collection($this->whenLoaded('users')),
            'unreadCount' => $this->unreadCountFor($viewer),
            'isPinned' => (bool) ($membership?->pivot?->is_pinned ?? false),
            'isArchived' => (bool) ($membership?->pivot?->is_archived ?? false),
            'isMuted' => (bool) ($membership?->pivot?->is_muted ?? false),
            'lastMessagePreview' => $lastMessagePreview,
            'lastMessageTime' => $lastMsg?->time_label ?? '',
            'lastMessageSenderId' => (string) ($lastMsg?->user?->slug ?? $lastMsg?->user_id ?? ''),
            'lastMessageStatus' => $lastMsg?->status ?? 'sent',
            'reverbChannel' => $this->reverb_channel,
            'hasMoreHistory' => (bool) ($this->has_more_history ?? false),
        ];
    }
}
