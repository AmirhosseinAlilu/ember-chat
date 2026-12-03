<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'name' => config('app.name'),
        'status' => 'operational',
        'reverb' => config('broadcasting.connections.reverb.key') ? 'configured' : 'unconfigured',
    ]);
});

// Broadcast auth on root /broadcasting/auth as well
Broadcast::routes(['middleware' => ['auth:sanctum', 'throttle:api']]);
