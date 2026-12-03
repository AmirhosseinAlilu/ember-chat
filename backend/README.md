# EmberChat Backend (`Laravel + Reverb + Sanctum`)

RESTful API and real-time WebSocket broadcasting server powering **EmberChat**.

## Setup & Migrations

```bash
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate:fresh --seed
```

## Running the API & WebSocket Daemon

```bash
# Terminal 1: HTTP REST API
php artisan serve --port=8000

# Terminal 2: Laravel Reverb WebSocket Server
php artisan reverb:start --debug
```

## Running Tests

```bash
php artisan test
```
