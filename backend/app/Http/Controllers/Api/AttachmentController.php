<?php

namespace App\Http\Controllers\Api;

use App\Events\MessageSent;
use App\Http\Controllers\Controller;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\MessageAttachment;
use App\Services\SecurityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AttachmentController extends Controller
{
    /**
     * Securely upload a validated file attachment and persist the message atomically.
     */
    public function store(Conversation $conversation, Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$conversation->users()->where('users.id', $user->id)->exists()) {
            SecurityLogger::denied('attachment.upload', ['conversation_id' => $conversation->id], $request);
            return response()->json(['message' => 'You are not a member of this conversation.'], 403);
        }

        $validated = $request->validate([
            'file' => ['required', 'file', 'max:5120', 'mimes:jpg,jpeg,png,webp,pdf,txt,ogg,mp3'],
            'content' => ['nullable', 'string', 'max:5000'],
            'tempId' => ['nullable', 'string', 'max:100'],
            'temp_id' => ['nullable', 'string', 'max:100'],
            'replyToId' => [
                'nullable',
                'integer',
                Rule::exists('messages', 'id')->where(
                    fn ($q) => $q->where('conversation_id', $conversation->id)->whereNull('deleted_at')
                ),
            ],
            'reply_to_id' => [
                'nullable',
                'integer',
                Rule::exists('messages', 'id')->where(
                    fn ($q) => $q->where('conversation_id', $conversation->id)->whereNull('deleted_at')
                ),
            ],
        ]);

        $uploadedFile = $request->file('file');
        $mimeType = (string) ($uploadedFile->getMimeType() ?: 'application/octet-stream');
        $extension = strtolower((string) $uploadedFile->getClientOriginalExtension());
        $safeBaseName = Str::limit(
            preg_replace('/[^a-zA-Z0-9._-]/', '_', basename((string) $uploadedFile->getClientOriginalName())),
            120,
            ''
        ) ?: ('attachment_' . Str::random(8) . ($extension ? '.' . $extension : ''));

        $type = 'file';
        if (str_starts_with($mimeType, 'image/')) {
            $type = 'image';
        } elseif (str_starts_with($mimeType, 'audio/')) {
            $type = 'audio';
        }

        $sizeBytes = max(0, (int) $uploadedFile->getSize());
        $sizeLabel = $sizeBytes >= 1048576
            ? number_format($sizeBytes / 1048576, 1) . ' MB'
            : max(1, (int) round($sizeBytes / 1024)) . ' KB';

        $storageFilename = Str::uuid()->toString() . ($extension ? '.' . $extension : '');
        $storedPath = Storage::disk('local')->putFileAs(
            "attachments/{$conversation->id}",
            $uploadedFile,
            $storageFilename
        );

        if (!$storedPath) {
            return response()->json(['message' => 'Failed to store uploaded file.'], 500);
        }

        $replyToId = $validated['replyToId'] ?? ($validated['reply_to_id'] ?? null);
        $tempId = $validated['tempId'] ?? ($validated['temp_id'] ?? null);

        $message = DB::transaction(function () use ($conversation, $user, $tempId, $replyToId, $validated, $type, $safeBaseName, $sizeLabel, $mimeType, $storedPath) {
            $msg = $conversation->messages()->create([
                'temp_id' => $tempId,
                'user_id' => $user->id,
                'reply_to_id' => $replyToId,
                'content' => $validated['content'] ?? '',
                'status' => 'sent',
            ]);

            $attachment = $msg->attachments()->create([
                'type' => $type,
                'name' => $safeBaseName,
                'size_label' => $sizeLabel,
                'url' => '#pending',
                'storage_path' => $storedPath,
                'mime_type' => $mimeType,
            ]);

            $attachment->update([
                'url' => "/api/attachments/{$attachment->id}/download",
            ]);

            $conversation->update([
                'last_message_id' => $msg->id,
            ]);

            return $msg;
        });

        $message->load([
            'user',
            'replyTo.user',
            'attachments',
            'reactions.user',
        ]);

        SecurityLogger::event('attachment.uploaded', [
            'conversation_id' => $conversation->id,
            'message_id' => $message->id,
            'mime_type' => $mimeType,
            'size_bytes' => $sizeBytes,
        ], $request);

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
     * Stream an authorized private attachment to a conversation participant.
     */
    public function download(MessageAttachment $attachment, Request $request): StreamedResponse
    {
        $user = $request->user();
        $conversation = $attachment->message?->conversation;

        if (!$conversation || !$conversation->users()->where('users.id', $user->id)->exists()) {
            SecurityLogger::denied('attachment.download', [
                'attachment_id' => $attachment->id,
            ], $request);
            abort(403, 'Unauthorized access to attachment.');
        }

        if (!$attachment->storage_path || !Storage::disk('local')->exists($attachment->storage_path)) {
            abort(404, 'Attachment file not found.');
        }

        $safeName = preg_replace('/[^a-zA-Z0-9._-]/', '_', (string) $attachment->name) ?: 'download';

        return Storage::disk('local')->download(
            $attachment->storage_path,
            $safeName,
            [
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store',
            ]
        );
    }
}
