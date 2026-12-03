<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SecurityLogger
{
    /**
     * Record a structured security audit event to the dedicated security log channel.
     *
     * @param array<string, mixed> $context
     */
    public static function event(string $action, array $context = [], ?Request $request = null): void
    {
        $req = $request ?? (app()->bound('request') ? request() : null);

        $payload = array_merge([
            'action' => $action,
            'ip' => $req?->ip(),
            'method' => $req?->method(),
            'path' => $req?->path(),
            'user_id' => $req?->user()?->id,
            'user_agent' => $req?->userAgent() ? mb_substr((string) $req->userAgent(), 0, 180) : null,
        ], $context);

        Log::channel('security')->info($action, $payload);
    }

    /**
     * Record an authorization denial (403) without exposing sensitive payloads.
     *
     * @param array<string, mixed> $context
     */
    public static function denied(string $resource, array $context = [], ?Request $request = null): void
    {
        $req = $request ?? (app()->bound('request') ? request() : null);

        $payload = array_merge([
            'action' => 'access.denied',
            'resource' => $resource,
            'ip' => $req?->ip(),
            'method' => $req?->method(),
            'path' => $req?->path(),
            'user_id' => $req?->user()?->id,
        ], $context);

        Log::channel('security')->warning('access.denied', $payload);
    }

    /**
     * Strip query parameters and sensitive tokens from exception messages before logging.
     */
    public static function safeExceptionMessage(\Throwable $e): string
    {
        return (string) preg_replace('/\?[^\s"\']*/', '?[REDACTED]', $e->getMessage());
    }
}
