<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $viewer = $request->user();
        $isSelfOrAuthPayload = isset($this->sanctum_token) || ($viewer && $viewer->id === $this->id);

        $data = [
            'id' => (string) ($this->slug ?? $this->id),
            'name' => $this->name,
            'username' => $this->username,
            'email' => $this->when($isSelfOrAuthPayload, $this->email),
            'emailVerified' => $this->when($isSelfOrAuthPayload, (bool) $this->email_verified_at),
            'roleTitle' => $this->role_title ?? 'Full-Stack Engineer',
            'department' => $this->department ?? 'Software Engineering',
            'avatarUrl' => $this->avatar_url ?? '',
            'avatarColor' => $this->accent_color ?? '#3B82F6',
            'accentColor' => $this->accent_color ?? '#3B82F6',
            'presence' => $this->presence ?? 'online',
            'lastSeenLabel' => $this->last_seen_label,
            'bio' => $this->bio ?? '',
            'preferences' => [
                'soundAlerts' => (bool) $this->sound_alerts,
                'desktopNotifications' => (bool) $this->desktop_notifications,
                'theme' => $this->theme ?? 'dark',
            ],
        ];

        if (isset($this->sanctum_token)) {
            $data['sanctumToken'] = $this->sanctum_token;
        }

        return $data;
    }
}
