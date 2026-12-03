<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ConversationResource;
use App\Models\Conversation;
use App\Models\User;
use App\Services\SecurityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class ConversationController extends Controller
{
    /**
     * List user conversations with eager loaded relations to eliminate N+1 queries.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $user = $request->user();

        $conversations = $user->conversations()
            ->with([
                'users',
                'lastMessage.user',
                'lastMessage.attachments',
            ])
            ->orderByPivot('is_pinned', 'desc')
            ->orderByDesc('conversations.updated_at')
            ->get();

        return ConversationResource::collection($conversations);
    }

    /**
     * Create a new private or group conversation.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'type' => ['nullable', 'string', 'in:private,group'],
            'title' => ['nullable', 'string', 'max:100'],
            'subtitle' => ['nullable', 'string', 'max:255'],
            'userId' => ['nullable'],
            'userIds' => ['nullable', 'array', 'max:50'],
            'userIds.*' => ['required'],
        ]);

        $type = $validated['type'] ?? 'private';

        if ($type === 'private') {
            $targetIdentifier = $validated['userId'] ?? ($validated['userIds'][0] ?? null);
            if (!$targetIdentifier) {
                return response()->json(['message' => 'Target user identifier is required.'], 422);
            }

            $targetUser = User::where('slug', $targetIdentifier)
                ->orWhere('id', is_numeric($targetIdentifier) ? (int) $targetIdentifier : 0)
                ->firstOrFail();

            if ($targetUser->id === $user->id) {
                return response()->json(['message' => 'You cannot start a direct conversation with yourself.'], 422);
            }

            // Check if private conversation already exists between these 2 users
            $existing = Conversation::where('type', 'private')
                ->whereHas('users', fn ($q) => $q->where('users.id', $user->id))
                ->whereHas('users', fn ($q) => $q->where('users.id', $targetUser->id))
                ->first();

            if ($existing) {
                $existing->load(['users', 'lastMessage.user', 'lastMessage.attachments']);
                return (new ConversationResource($existing))->response();
            }

            $conversation = Conversation::create([
                'slug' => 'conv-' . Str::slug($targetUser->username ?: $targetUser->name) . '-' . Str::random(4),
                'type' => 'private',
                'created_by' => $user->id,
            ]);

            $conversation->users()->attach([
                $user->id => ['role' => 'admin', 'joined_at' => now()],
                $targetUser->id => ['role' => 'member', 'joined_at' => now()],
            ]);

            $conversation->load(['users', 'lastMessage.user', 'lastMessage.attachments']);
            return (new ConversationResource($conversation))
                ->response()
                ->setStatusCode(201);
        }

        // Group creation
        $title = trim($validated['title'] ?? 'New Channel');
        $conversation = Conversation::create([
            'slug' => 'conv-' . Str::slug($title) . '-' . Str::random(6),
            'type' => 'group',
            'title' => $title,
            'subtitle' => $validated['subtitle'] ?? null,
            'created_by' => $user->id,
            'accent_color' => '#6366F1',
        ]);

        $members = [$user->id => ['role' => 'admin', 'joined_at' => now()]];
        if (!empty($validated['userIds'])) {
            $otherUsers = User::whereIn('slug', $validated['userIds'])
                ->orWhereIn('id', array_filter($validated['userIds'], 'is_numeric'))
                ->get();

            foreach ($otherUsers as $ou) {
                if ($ou->id !== $user->id) {
                    $members[$ou->id] = ['role' => 'member', 'joined_at' => now()];
                }
            }
        }

        $conversation->users()->attach($members);
        $conversation->load(['users', 'lastMessage.user', 'lastMessage.attachments']);

        return (new ConversationResource($conversation))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Get details of a single conversation.
     */
    public function show(Conversation $conversation, Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$conversation->users()->where('users.id', $user->id)->exists()) {
            SecurityLogger::denied('conversation.show', ['conversation_id' => $conversation->id], $request);
            return response()->json(['message' => 'Unauthorized access to this conversation.'], 403);
        }

        $conversation->load(['users', 'lastMessage.user', 'lastMessage.attachments']);
        return (new ConversationResource($conversation))->response();
    }

    /**
     * Toggle pinned status for the current user.
     */
    public function togglePin(Conversation $conversation, Request $request): JsonResponse
    {
        $user = $request->user();
        $membership = $conversation->users()->where('users.id', $user->id)->first();

        if (!$membership) {
            SecurityLogger::denied('conversation.pin', ['conversation_id' => $conversation->id], $request);
            return response()->json(['message' => 'Conversation membership not found.'], 404);
        }

        $newPinned = !((bool) $membership->pivot->is_pinned);
        $conversation->users()->updateExistingPivot($user->id, ['is_pinned' => $newPinned]);

        return response()->json([
            'isPinned' => $newPinned,
            'message' => $newPinned ? 'Conversation pinned.' : 'Conversation unpinned.',
        ]);
    }

    /**
     * Toggle archived status for the current user.
     */
    public function toggleArchive(Conversation $conversation, Request $request): JsonResponse
    {
        $user = $request->user();
        $membership = $conversation->users()->where('users.id', $user->id)->first();

        if (!$membership) {
            SecurityLogger::denied('conversation.archive', ['conversation_id' => $conversation->id], $request);
            return response()->json(['message' => 'Conversation membership not found.'], 404);
        }

        $newArchived = !((bool) $membership->pivot->is_archived);
        $conversation->users()->updateExistingPivot($user->id, ['is_archived' => $newArchived]);

        return response()->json([
            'isArchived' => $newArchived,
            'message' => $newArchived ? 'Conversation archived.' : 'Conversation unarchived.',
        ]);
    }
}
