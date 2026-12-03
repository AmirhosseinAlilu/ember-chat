<?php

namespace App\Events;

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MessageRead implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * @param array<string>|null $messageIds
     */
    public function __construct(
        public Conversation $conversation,
        public User $reader,
        public ?string $messageId = null,
        public ?array $messageIds = null
    ) {
    }

    /**
     * Get the channels the event should broadcast on.
     *
     * @return array<int, \Illuminate\Broadcasting\Channel>
     */
    public function broadcastOn(): array
    {
        $convId = (string) ($this->conversation->slug ?? $this->conversation->id);
        return [
            new PresenceChannel('chat.' . $convId),
        ];
    }

    /**
     * Broadcast event name.
     */
    public function broadcastAs(): string
    {
        return 'MessageRead';
    }

    /**
     * Data payload sent over Reverb.
     *
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'conversationId' => (string) ($this->conversation->slug ?? $this->conversation->id),
            'messageId' => $this->messageId,
            'messageIds' => $this->messageIds,
            'readerId' => (string) ($this->reader->slug ?? $this->reader->id),
            'readAtIso' => now()->toISOString(),
        ];
    }
}
