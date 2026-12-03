<?php

namespace App\Events;

use App\Http\Resources\MessageResource;
use App\Models\Message;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MessageSent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public Message $message)
    {
    }

    /**
     * Get the channels the event should broadcast on.
     *
     * @return array<int, \Illuminate\Broadcasting\Channel>
     */
    public function broadcastOn(): array
    {
        $convId = (string) ($this->message->conversation?->slug ?? $this->message->conversation_id);
        return [
            new PresenceChannel('chat.' . $convId),
        ];
    }

    /**
     * Broadcast event name.
     */
    public function broadcastAs(): string
    {
        return 'MessageSent';
    }

    /**
     * Data payload sent over Reverb.
     *
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        $this->message->loadMissing(['user', 'attachments', 'replyTo.user', 'reactions.user']);
        return [
            'message' => (new MessageResource($this->message))->resolve(),
            'conversationId' => (string) ($this->message->conversation?->slug ?? $this->message->conversation_id),
        ];
    }
}
