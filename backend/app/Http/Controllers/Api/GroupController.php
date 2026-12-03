<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\GroupMetadataResource;
use App\Models\Conversation;
use App\Models\User;
use App\Services\SecurityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GroupController extends Controller
{
    /**
     * Helper to verify group membership and active admin role check.
     */
    protected function authorizeGroupAccess(Conversation $conversation, User $user, bool $requireAdmin = false): void
    {
        if ($conversation->type !== 'group') {
            abort(400, 'This conversation is not a group channel.');
        }

        $membership = $conversation->users()->where('users.id', $user->id)->first();
        if (!$membership) {
            SecurityLogger::denied('group.access', ['conversation_id' => $conversation->id]);
            abort(403, 'You are not a member of this group.');
        }

        if ($requireAdmin && $membership->pivot->role !== 'admin') {
            SecurityLogger::denied('group.admin', ['conversation_id' => $conversation->id]);
            abort(403, 'Group administrator privileges are required for this action.');
        }
    }

    /**
     * Get group metadata and member directory.
     */
    public function show(Conversation $conversation, Request $request): JsonResponse
    {
        $this->authorizeGroupAccess($conversation, $request->user(), false);

        $conversation->load('users');
        return (new GroupMetadataResource($conversation))->response();
    }

    /**
     * Update group settings (Name, Description, Avatar).
     */
    public function update(Conversation $conversation, Request $request): JsonResponse
    {
        $this->authorizeGroupAccess($conversation, $request->user(), true);

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:70'],
            'description' => ['required', 'string', 'min:6', 'max:240'],
            'avatarUrl' => ['nullable', 'string', 'max:500', 'url:https'],
            'avatarColorHex' => ['nullable', 'string', 'in:#3B82F6,#10B981,#8B5CF6,#F59E0B,#EC4899,#6366F1,#F43F5E,#94A3B8'],
        ], [
            'name.required' => 'Group name is required.',
            'name.min' => 'Group name must be at least 3 characters.',
            'name.max' => 'Group name cannot exceed 70 characters.',
            'description.required' => 'Group description is required.',
            'description.min' => 'Group description must be at least 6 characters.',
            'description.max' => 'Group description cannot exceed 240 characters.',
            'avatarUrl.url' => 'Group avatar URL must be a valid HTTPS URL.',
            'avatarColorHex.in' => 'The selected group color hex is invalid.',
        ]);

        $conversation->title = trim($validated['name']);
        $conversation->subtitle = trim($validated['description']);

        if (array_key_exists('avatarUrl', $validated) && $validated['avatarUrl'] !== null) {
            $conversation->avatar_url = $validated['avatarUrl'];
        }
        if (!empty($validated['avatarColorHex'])) {
            $conversation->accent_color = $validated['avatarColorHex'];
        }

        $conversation->save();
        $conversation->load('users');

        SecurityLogger::event('group.updated', ['conversation_id' => $conversation->id], $request);

        return (new GroupMetadataResource($conversation))->response();
    }

    /**
     * Add new members to the group (Admin only).
     */
    public function addMembers(Conversation $conversation, Request $request): JsonResponse
    {
        $this->authorizeGroupAccess($conversation, $request->user(), true);

        $validated = $request->validate([
            'userIds' => ['required', 'array', 'min:1', 'max:50'],
            'userIds.*' => ['required'],
        ], [
            'userIds.required' => 'Please select at least one user to add.',
        ]);

        $existingMemberIds = $conversation->users()->pluck('users.id')->all();

        $usersToAdd = User::whereIn('slug', $validated['userIds'])
            ->orWhereIn('id', array_filter($validated['userIds'], 'is_numeric'))
            ->get();

        $attachData = [];
        foreach ($usersToAdd as $newUser) {
            if (!in_array($newUser->id, $existingMemberIds, true)) {
                $attachData[$newUser->id] = [
                    'role' => 'member',
                    'joined_at' => now(),
                ];
            }
        }

        if (!empty($attachData)) {
            $conversation->users()->attach($attachData);
            SecurityLogger::event('group.members_added', [
                'conversation_id' => $conversation->id,
                'added_user_ids' => array_keys($attachData),
            ], $request);
        }

        $conversation->load('users');
        return (new GroupMetadataResource($conversation))->response();
    }

    /**
     * Promote or demote group member.
     */
    public function updateMemberRole(Conversation $conversation, User $member, Request $request): JsonResponse
    {
        $this->authorizeGroupAccess($conversation, $request->user(), true);

        if (!$conversation->users()->where('users.id', $member->id)->exists()) {
            abort(404, 'Target user is not a member of this group.');
        }

        $validated = $request->validate([
            'newRole' => ['nullable', 'string', 'in:admin,member'],
            'role' => ['nullable', 'string', 'in:admin,member'],
        ]);

        $role = $validated['newRole'] ?? ($validated['role'] ?? 'member');

        if ($conversation->created_by === $member->id && $role !== 'admin') {
            abort(403, 'The group creator cannot be demoted.');
        }

        $conversation->users()->updateExistingPivot($member->id, [
            'role' => $role,
        ]);

        SecurityLogger::event('group.member_role_changed', [
            'conversation_id' => $conversation->id,
            'target_user_id' => $member->id,
            'new_role' => $role,
        ], $request);

        $conversation->load('users');
        return (new GroupMetadataResource($conversation))->response();
    }

    /**
     * Remove member from group.
     */
    public function removeMember(Conversation $conversation, User $member, Request $request): JsonResponse
    {
        $this->authorizeGroupAccess($conversation, $request->user(), true);

        if (!$conversation->users()->where('users.id', $member->id)->exists()) {
            abort(404, 'Target user is not a member of this group.');
        }

        if ($conversation->created_by === $member->id) {
            abort(403, 'The group creator cannot be removed from the channel.');
        }

        $conversation->users()->detach($member->id);

        SecurityLogger::event('group.member_removed', [
            'conversation_id' => $conversation->id,
            'target_user_id' => $member->id,
        ], $request);

        $conversation->load('users');
        return (new GroupMetadataResource($conversation))->response();
    }

    /**
     * Leave group.
     */
    public function leave(Conversation $conversation, Request $request): JsonResponse
    {
        $this->authorizeGroupAccess($conversation, $request->user(), false);

        $conversation->users()->detach($request->user()->id);

        SecurityLogger::event('group.left', ['conversation_id' => $conversation->id], $request);

        return response()->json([
            'message' => 'You have left the group.',
        ]);
    }

    /**
     * Delete entire group.
     */
    public function destroy(Conversation $conversation, Request $request): JsonResponse
    {
        $this->authorizeGroupAccess($conversation, $request->user(), true);

        SecurityLogger::event('group.deleted', ['conversation_id' => $conversation->id], $request);

        $conversation->delete();

        return response()->json([
            'message' => 'Group deleted successfully.',
        ]);
    }
}
