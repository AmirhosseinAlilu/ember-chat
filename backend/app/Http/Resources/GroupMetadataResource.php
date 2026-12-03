<?php

namespace App\Http\Resources;

use App\Models\Message;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GroupMetadataResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $viewer = $request->user();
        $members = $this->users->map(function (User $user) use ($viewer) {
            $joinedAt = $user->pivot?->joined_at;
            $joinedLabel = 'New member';
            if ($joinedAt) {
                $joinedLabel = 'Joined ' . Message::formatDisplayDate(Carbon::parse($joinedAt));
            }

            $memberData = [
                'id' => (string) ($user->slug ?? $user->id),
                'name' => $user->name,
                'username' => $user->username,
                'roleTitle' => $user->role_title ?? 'Full-Stack Engineer',
                'department' => $user->department,
                'avatarUrl' => $user->avatar_url ?? '',
                'presence' => $user->presence ?? 'online',
                'role' => $user->pivot?->role ?? 'member',
                'isCreator' => $this->created_by ? ($user->id === $this->created_by) : false,
                'joinedAtLabel' => $joinedLabel,
            ];

            if ($viewer && $viewer->id === $user->id) {
                $memberData['email'] = $user->email;
            }

            return $memberData;
        });

        $createdAtLabel = $this->created_at
            ? Message::formatDisplayDate($this->created_at)
            : 'Today';

        return [
            'groupId' => (string) ($this->slug ?? $this->id),
            'name' => $this->title ?? 'Untitled Group',
            'description' => $this->subtitle ?? '',
            'avatarUrl' => $this->avatar_url ?? '',
            'avatarColorHex' => $this->accent_color ?? '#3B82F6',
            'createdAtLabel' => $createdAtLabel,
            'members' => $members,
        ];
    }
}
