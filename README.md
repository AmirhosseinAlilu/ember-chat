# EmberChat — Enterprise Real-Time Messaging Platform

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=000)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![PHP](https://img.shields.io/badge/PHP-8.4-777BB4?style=flat-square&logo=php&logoColor=white)](https://php.net)
[![Laravel](https://img.shields.io/badge/Laravel-13%20API-FF2D20?style=flat-square&logo=laravel&logoColor=white)](https://laravel.com)
[![Laravel Reverb](https://img.shields.io/badge/Laravel%20Reverb-WebSockets-F97316?style=flat-square&logo=laravel&logoColor=white)](https://reverb.laravel.com)
[![Sanctum](https://img.shields.io/badge/Laravel%20Sanctum-Auth-10B981?style=flat-square)](https://laravel.com/docs/sanctum)

A full-stack portfolio monorepo implementing an **enterprise real-time team messaging platform** built with **React 19 + TypeScript + Tailwind CSS v4** (`./frontend`) and a **PHP 8.4 + Laravel 13 + Laravel Reverb + Laravel Sanctum** API (`./backend`).

Designed around zero-flicker **Optimistic UI**, real-time **Presence channels & typing whispers**, **ELOQUENT N+1 elimination**, **cursor-based history pagination**, and **RBAC group administration**.

---

## Core Engineering Highlights

### 1. Real-Time WebSockets with Laravel Reverb & Echo
- **Presence Channels (`presence-chat.{conversation}`):** Tracks live online participants via `.here()`, `.joining()`, and `.leaving()` reducers (`frontend/src/hooks/useChatRealtime.ts`).
- **Authenticated Channel Handshake:** Custom Sanctum authorizer (`createSanctumEchoAuthorizer` in `frontend/src/lib/echo.ts`) forwards both `X-XSRF-TOKEN` cookies and `Authorization: Bearer` headers to `/api/broadcasting/auth`, verified by `routes/channels.php`.
- **Zero-DB Typing Whispers:** Throttled client-to-client `channel.whisper('typing')` events broadcast live typing states without hitting MySQL.
- **Connection Recovery & Badge:** Live `ConnectionBadge` displays `Reverb Connected`, `Reconnecting...`, or `Disconnected` with manual/automatic recovery controls.

### 2. Optimistic UI & `tempId` Reconciliation
- Outgoing messages appear instantaneously in the chat stream with a client-generated `tempId` (`status: 'sending'`).
- Server broadcasts (`App\Events\MessageSent` implementing `ShouldBroadcastNow`) echo back `tempId` so the client reconciles delivery cleanly without duplicate DOM entries (`shouldAcceptIncomingMessage`).
- Read receipts (`App\Events\MessageRead`) transition message indicators to emerald double-checks (`#10B981`) in real time.

### 3. Live Performance, Redis Cache & SQL N+1 Telemetry HUD
- Interactive developer HUD (`TelemetryHudModal.tsx`) accessible directly from the navigation rail and chat header.
- Compares **Eloquent Eager Loading** (`with(['user', 'replyTo.user', 'attachments', 'reactions.user'])`, 4 queries) against unoptimized lazy loading (`1 + 3N` queries).
- Tracks simulated Redis cache hits/misses, manual tag invalidation, and cursor pagination latency alongside a live WebSocket & SQL event stream.

### 4. Cursor-Based History Pagination & Composite Indexing
- `GET /api/conversations/{conversation}/messages` uses Laravel `cursorPaginate()` backed by composite B-Tree indexes on `(conversation_id, id)` and `(conversation_id, created_at)`.
- Eliminates deep-offset SQL degradation on large message tables and integrates with top-scroll viewport loading in `ChatWindow.tsx`.

### 5. Authentication, 422 Validation Mapping & Profile Customization
- Unified Sanctum authentication gateway (`AuthPage.tsx`) supporting Sign In, Create Account with a 4-bar live password strength meter, Forgot Password modal, and **1-Click Demo Access** (`?autostart=1` also supported).
- Direct mapping of Laravel `422 Unprocessable Entity` payloads (`{ message, errors: Record<string, string[]> }`) to inline field callouts, plus an interactive **Laravel 422 Error Simulator** toggle.
- Live profile customization (`ProfileSettingsModal.tsx`) updates `--color-user-accent` and generates dynamic inline SVG avatars in real time across chat bubbles and rings.

### 6. RBAC Channel Management & Rich Messaging
- **Group Administration (`GroupSettingsModal.tsx`, `GroupController.php`):** Role-based access control (`admin` vs `member`), live role simulator toggle, member promotion/demotion, directory search invites (`AddMemberModal.tsx`), member removal, and Danger Zone leave/delete workflows.
- **Rich Message Stream:** Reply-to quoting with smooth scroll-to-target, emoji reaction picker & aggregated reaction pills, inline syntax-formatted code snippets, SVG/image lightbox preview, file attachments, and voice note recording simulation.

---

## Repository Structure

```text
.
├── backend/                     # Laravel 13 + Reverb + Sanctum API
│   ├── app/
│   │   ├── Events/              # MessageSent & MessageRead (ShouldBroadcastNow)
│   │   ├── Http/
│   │   │   ├── Controllers/Api/ # Auth, Profile, Conversation, Message, Group
│   │   │   └── Resources/       # Exact TypeScript-aligned JSON serializers
│   │   └── Models/              # User, Conversation, Message, Attachment, Reaction
│   ├── config/cors.php          # Configured for localhost:3000 & localhost:5173
│   ├── database/
│   │   ├── migrations/          # Indexed schema for chats, pivots, media & reactions
│   │   └── seeders/             # Realistic engineering team conversations & media
│   ├── routes/
│   │   ├── api.php              # Sanctum-protected REST & broadcasting routes
│   │   └── channels.php         # Presence channel authorization callbacks
│   └── tests/Feature/           # 7 comprehensive PHPUnit feature test suites
└── frontend/                    # React 19 + TypeScript + Tailwind CSS v4 SPA
    ├── src/
    │   ├── components/          # Modular auth, chat, sidebar, settings & HUD UI
    │   ├── data/                # Standalone demo dataset matching seeded DB
    │   ├── hooks/               # useChatState, useChatRealtime, useUserProfile, useGroupManagement
    │   ├── lib/echo.ts          # Laravel Echo + Sanctum authorizer configuration
    │   ├── types/               # Strict TypeScript interfaces for API & Reverb
    │   └── utils/               # Message grouping, telemetry math & form validators
    └── package.json
```

---

## Quick Start

### Prerequisites
- **PHP 8.3+** (tested on PHP 8.4) & **Composer**
- **MySQL 8+** (or SQLite fallback)
- **Node.js 20+** & **npm**

### 1. Backend Setup (`./backend`)

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Ensure a MySQL database named `ember_chat` exists (update `.env` credentials if needed), then run migrations and seeders:

```bash
php artisan migrate:fresh --seed
```

Start the API server and the Laravel Reverb WebSocket server in separate terminals:

```bash
# Terminal 1 — REST API (http://localhost:8000)
php artisan serve --port=8000

# Terminal 2 — Reverb WebSocket Server (ws://127.0.0.1:8080)
php artisan reverb:start --debug
```

### 2. Frontend Setup (`./frontend`)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open **`http://localhost:3000`** in your browser.
The frontend works seamlessly both **standalone** (with built-in real-time bot/WebSocket simulation for instant portfolio evaluation) and connected to the live Laravel Reverb backend (`VITE_REVERB_LIVE="true"`).

---

## Demo Accounts (Seeded in `DatabaseSeeder`)

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Principal Architect** | Amirhossein Aliloo | `amir@emberchat.dev` | `password123` |
| **Lead Product Designer** | Sarah Jenkins | `sarah@emberchat.dev` | `password123` |
| **Staff Backend Architect** | Marcus Vance | `marcus@emberchat.dev` | `password123` |
| **Senior DevOps / SRE** | Elena Rostova | `elena@emberchat.dev` | `password123` |

---

## API & WebSocket Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/register` | Register account & issue Sanctum Bearer token |
| `POST` | `/api/login` | Authenticate & issue Sanctum Bearer token |
| `POST` | `/api/logout` | Revoke active Sanctum token & set offline |
| `GET` | `/api/user` | Fetch authenticated user profile |
| `GET` | `/api/users` | Search organization member directory |
| `PUT` | `/api/user/profile` | Update name, bio, accent color & preferences |
| `PUT` | `/api/user/password` | Update password with `current_password` verification |
| `GET` | `/api/conversations` | Eager-loaded conversation list with unread counts |
| `POST` | `/api/conversations` | Start direct chat or create group channel |
| `PATCH` | `/api/conversations/{id}/pin` | Toggle pinned conversation state |
| `PATCH` | `/api/conversations/{id}/archive` | Toggle archived conversation state |
| `GET` | `/api/conversations/{id}/messages` | Cursor-paginated messages (`cursorPaginate`) |
| `POST` | `/api/conversations/{id}/messages` | Persist message, attach media & broadcast `.MessageSent` |
| `POST` | `/api/conversations/{id}/read` | Mark thread read & broadcast `.MessageRead` |
| `POST` | `/api/messages/{id}/reactions` | Toggle emoji reaction on message |
| `GET` / `PUT` | `/api/groups/{id}` | Inspect or update group metadata & avatar |
| `POST` | `/api/groups/{id}/members` | Add organization members to channel |
| `PATCH` / `DELETE` | `/api/groups/{id}/members/{member}` | Update member role (`admin`/`member`) or remove |
| `POST` | `/api/broadcasting/auth` | Authorize `presence-chat.{id}` Reverb channels |

---

## Running Automated Tests

### Backend (PHPUnit Feature & Unit Suites)
```bash
cd backend
php artisan test
```

### Frontend (TypeScript Typecheck, Unit Suites & Production Build)
```bash
cd frontend
npm run lint
npm test
npm run build
```

---

## Author

**Amirhossein Aliloo** — Full-Stack Engineer & Realtime Systems Architect
GitHub: [@AmirhosseinAlilu](https://github.com/AmirhosseinAlilu)
