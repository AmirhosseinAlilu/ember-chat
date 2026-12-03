<?php

namespace App\Http\Controllers\Api;

use App\Events\MessageRead;
use App\Events\MessageSent;
use App\Http\Controllers\Controller;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\MessageReaction;
use App\Services\SecurityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class MessageController extends Controller
{
    /**
     * Get paginated messages for a conversation.
     */
    public function index(Conversation $conversation, Request $request): AnonymousResourceCollection
    {
        $user = $request->user();
        if (!$conversation->users()->where('users.id', $user->id)->exists()) {
            SecurityLogger::denied('conversation.messages.list', ['conversation_id' => $conversation->id], $request);
            abort(403, 'Unauthorized access to conversation messages.');
        }

        $perPage = max(1, min((int) $request->query('per_page', 30), 100));

        $messages = $conversation->messages()
            ->with([
                'user',
                'replyTo.user',
                'attachments',
                'reactions.user',
            ])
            ->orderBy('id', 'asc')
            ->cursorPaginate($perPage);

        return MessageResource::collection($messages);
    }

    /**
     * Send a new message into the conversation.
     */
    public function store(Conversation $conversation, Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$conversation->users()->where('users.id', $user->id)->exists()) {
            SecurityLogger::denied('conversation.messages.store', ['conversation_id' => $conversation->id], $request);
            return response()->json(['message' => 'You are not a member of this conversation.'], 403);
        }

        $sameConversationReplyRule = Rule::exists('messages', 'id')->where(
            fn ($q) => $q->where('conversation_id', $conversation->id)->whereNull('deleted_at')
        );

        $validated = $request->validate([
            'content' => ['nullable', 'string', 'max:5000'],
            'tempId' => ['nullable', 'string', 'max:100'],
            'temp_id' => ['nullable', 'string', 'max:100'],
            'replyToId' => ['nullable', 'integer', $sameConversationReplyRule],
            'reply_to_id' => ['nullable', 'integer', $sameConversationReplyRule],
            'attachments' => ['nullable', 'array', 'max:10'],
            'attachments.*.type' => ['required', 'string', 'in:image,file,code,audio'],
            'attachments.*.name' => ['required', 'string', 'max:255'],
            'attachments.*.sizeLabel' => ['nullable', 'string', 'max:32'],
            'attachments.*.url' => [
                'required',
                'string',
                'max:1000',
                'regex:/^(#[a-zA-Z0-9_-]{1,64}|\/api\/attachments\/\d+\/download|https:\/\/[^\s"\'<>]+)$/i',
            ],
            'attachments.*.mimeType' => [
                'nullable',
                'string',
                'max:100',
                'regex:/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i',
            ],
            'attachments.*.codeSnippet' => ['nullable', 'string', 'max:10000'],
            'attachments.*.durationLabel' => ['nullable', 'string', 'max:32'],
        ], [
            'replyToId.exists' => 'The replied message does not exist in this conversation.',
            'reply_to_id.exists' => 'The replied message does not exist in this conversation.',
            'attachments.*.url.regex' => 'Attachment URL must use HTTPS, an internal attachment path, or a safe fragment anchor.',
        ]);

        $content = trim((string) ($validated['content'] ?? ''));
        if ($content === '' && empty($validated['attachments'])) {
            return response()->json([
                'message' => 'Message content or at least one attachment is required.',
                'errors' => ['content' => ['Message content or at least one attachment is required.']],
            ], 422);
        }

        $replyToId = $validated['replyToId'] ?? ($validated['reply_to_id'] ?? null);
        $tempId = $validated['tempId'] ?? ($validated['temp_id'] ?? null);

        $message = $conversation->messages()->create([
            'temp_id' => $tempId,
            'user_id' => $user->id,
            'reply_to_id' => $replyToId,
            'content' => $validated['content'] ?? '',
            'status' => 'sent',
        ]);

        if (!empty($validated['attachments'])) {
            foreach ($validated['attachments'] as $att) {
                $message->attachments()->create([
                    'type' => $att['type'],
                    'name' => $att['name'],
                    'size_label' => $att['sizeLabel'] ?? '1.2 MB',
                    'url' => $att['url'],
                    'mime_type' => $att['mimeType'] ?? 'application/octet-stream',
                    'preview_svg_data_uri' => null,
                    'code_snippet' => $att['codeSnippet'] ?? null,
                    'duration_label' => $att['durationLabel'] ?? null,
                ]);
            }
        }

        $conversation->update([
            'last_message_id' => $message->id,
        ]);

        // Eager load for resource and broadcast
        $message->load([
            'user',
            'replyTo.user',
            'attachments',
            'reactions.user',
        ]);

        // Broadcast to Reverb presence channel
        try {
            broadcast(new MessageSent($message))->toOthers();
        } catch (\Throwable $e) {
            SecurityLogger::event('broadcast.error', [
                'event' => 'MessageSent',
                'message_id' => $message->id,
                'error' => SecurityLogger::safeExceptionMessage($e),
            ], $request);
        }

        return (new MessageResource($message))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Mark conversation messages as read and broadcast receipt.
     */
    public function markAsRead(Conversation $conversation, Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$conversation->users()->where('users.id', $user->id)->exists()) {
            SecurityLogger::denied('conversation.messages.read', ['conversation_id' => $conversation->id], $request);
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $conversation->users()->updateExistingPivot($user->id, [
            'last_read_at' => now(),
        ]);

        $messageId = $request->input('messageId') ?? $request->input('message_id');
        $messageIds = $request->input('messageIds') ?? $request->input('message_ids');

        $query = $conversation->messages()->where('user_id', '!=', $user->id);
        if ($messageId) {
            $query->where('id', $messageId);
        } elseif (!empty($messageIds) && is_array($messageIds)) {
            $query->whereIn('id', $messageIds);
        }
        $query->where('status', '!=', 'read')->update(['status' => 'read']);

        try {
            broadcast(new MessageRead($conversation, $user, $messageId ? (string) $messageId : null, $messageIds))->toOthers();
        } catch (\Throwable $e) {
            SecurityLogger::event('broadcast.error', [
                'event' => 'MessageRead',
                'conversation_id' => $conversation->id,
                'error' => SecurityLogger::safeExceptionMessage($e),
            ], $request);
        }

        return response()->json([
            'success' => true,
            'readAt' => now()->toISOString(),
        ]);
    }

    /**
     * Toggle emoji reaction on a message.
     */
    public function toggleReaction(Message $message, Request $request): JsonResponse
    {
        $user = $request->user();
        $conversation = $message->conversation;

        if (!$conversation || !$conversation->users()->where('users.id', $user->id)->exists()) {
            SecurityLogger::denied('message.reaction', ['message_id' => $message->id], $request);
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $validated = $request->validate([
            'emoji' => ['required', 'string', 'max:16'],
        ]);

        $emoji = trim($validated['emoji']);

        $existing = MessageReaction::where('message_id', $message->id)
            ->where('user_id', $user->id)
            ->where('emoji', $emoji)
            ->first();

        if ($existing) {
            $existing->delete();
        } else {
            MessageReaction::create([
                'message_id' => $message->id,
                'user_id' => $user->id,
                'emoji' => $emoji,
            ]);
        }

        $message->load([
            'user',
            'replyTo.user',
            'attachments',
            'reactions.user',
        ]);

        return (new MessageResource($message))->response();
    }
}
