import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

/**
 * Represent the connection lifecycle states of the Laravel Reverb / Pusher WebSocket client.
 */
export type ReverbConnectionState = 'connected' | 'reconnecting' | 'disconnected';

/**
 * Authorization callback payload returned by Laravel's `/api/broadcasting/auth` endpoint
 * for Private (`private-*`) and Presence (`presence-*`) channels.
 */
export interface BroadcastingAuthResponse {
  auth: string;
  channel_data?: string;
  shared_secret?: string;
}

export interface EchoEnvConfig {
  appKey: string;
  wsHost: string;
  wsPort: number;
  wssPort: number;
  forceTLS: boolean;
  apiBaseUrl: string;
  authEndpoint: string;
  liveSocketEnabled: boolean;
}

declare global {
  interface Window {
    Pusher?: typeof Pusher;
    Echo?: Echo<'reverb'>;
  }
}

/**
 * Default pre-configured Laravel Reverb public connection settings.
 * Note: REVERB_APP_SECRET must remain strictly on the server and NEVER in frontend bundles.
 */
export const DEFAULT_REVERB_CREDENTIALS = {
  appId: '849201',
  appKey: 'ember_reverb_9f8e7d6c5b4a3f2e1d0c',
  wsHost: '127.0.0.1',
  wsPort: 8080,
  scheme: 'http',
  apiBaseUrl: 'http://localhost:8000',
} as const;

/**
 * Safely reads Vite environment variables with fallback support for Node.js test environments.
 */
export function resolveEchoEnvConfig(
  overrides?: Partial<EchoEnvConfig>
): EchoEnvConfig {
  const metaEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | boolean | undefined>)
      : {};

  const appKey =
    overrides?.appKey ??
    (typeof metaEnv.VITE_REVERB_APP_KEY === 'string' && metaEnv.VITE_REVERB_APP_KEY
      ? metaEnv.VITE_REVERB_APP_KEY
      : DEFAULT_REVERB_CREDENTIALS.appKey);

  const wsHost =
    overrides?.wsHost ??
    (typeof metaEnv.VITE_REVERB_HOST === 'string' && metaEnv.VITE_REVERB_HOST
      ? metaEnv.VITE_REVERB_HOST
      : typeof window !== 'undefined'
      ? window.location.hostname
      : '127.0.0.1');

  const rawPort =
    overrides?.wsPort ??
    (typeof metaEnv.VITE_REVERB_PORT === 'string'
      ? Number.parseInt(metaEnv.VITE_REVERB_PORT, 10)
      : 8080);

  const wsPort = Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 8080;

  const scheme =
    typeof metaEnv.VITE_REVERB_SCHEME === 'string'
      ? metaEnv.VITE_REVERB_SCHEME
      : 'http';

  const forceTLS = overrides?.forceTLS ?? scheme === 'https';
  const wssPort = overrides?.wssPort ?? (forceTLS ? 443 : wsPort);

  const apiBaseUrl =
    overrides?.apiBaseUrl ??
    (typeof metaEnv.VITE_API_BASE_URL === 'string' && metaEnv.VITE_API_BASE_URL
      ? metaEnv.VITE_API_BASE_URL.replace(/\/+$/, '')
      : '');

  const authEndpoint =
    overrides?.authEndpoint ?? `${apiBaseUrl}/api/broadcasting/auth`;

  // Only open a raw TCP WebSocket automatically if VITE_REVERB_LIVE="true" or explicitly requested,
  // preventing headless browser console noise when demonstrating without a local PHP Reverb daemon.
  const liveSocketEnabled =
    overrides?.liveSocketEnabled ?? metaEnv.VITE_REVERB_LIVE === 'true';

  return {
    appKey,
    wsHost,
    wsPort,
    wssPort,
    forceTLS,
    apiBaseUrl,
    authEndpoint,
    liveSocketEnabled,
  };
}

/**
 * Extracts the `XSRF-TOKEN` cookie value set by `GET /sanctum/csrf-cookie` for stateful SPA authentication.
 */
export function getSanctumXsrfCookie(cookieSource?: string): string | null {
  const rawCookies =
    cookieSource ?? (typeof document !== 'undefined' ? document.cookie : '');
  if (!rawCookies) {
    return null;
  }

  const match = rawCookies
    .split(';')
    .map((part) => part.trim())
    .find((row) => row.startsWith('XSRF-TOKEN='));

  if (!match) {
    return null;
  }

  try {
    return decodeURIComponent(match.slice('XSRF-TOKEN='.length));
  } catch {
    return match.slice('XSRF-TOKEN='.length);
  }
}

let inMemorySanctumToken: string | null = null;

/**
 * Retrieves the active Sanctum Bearer token from in-memory session state.
 * Avoids persisting long-lived tokens in localStorage where XSS could read them across sessions.
 */
export function getSanctumBearerToken(): string | null {
  return inMemorySanctumToken;
}

/**
 * Stores or clears the active Sanctum Bearer token in memory and scrubs legacy storage entries.
 */
export function setSanctumBearerToken(token: string | null): void {
  inMemorySanctumToken = token;
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem('sanctum_token');
    window.sessionStorage.removeItem('sanctum_token');
  } catch {
    // Ignore storage access errors in restricted iframes
  }
}

/**
 * Custom Laravel Echo `authorizer` factory that forwards Sanctum CSRF cookies (`X-XSRF-TOKEN`)
 * and Bearer tokens (`Authorization: Bearer ...`) to `/api/broadcasting/auth` to authorize
 * private (`private-*`) and presence (`presence-*`) channels securely.
 */
export function createSanctumEchoAuthorizer(options?: {
  authEndpoint?: string;
  getToken?: () => string | null;
  getXsrfToken?: () => string | null;
  fetchImpl?: typeof fetch;
}) {
  const config = resolveEchoEnvConfig();
  const authEndpoint = options?.authEndpoint ?? config.authEndpoint;
  const getToken = options?.getToken ?? getSanctumBearerToken;
  const getXsrfToken = options?.getXsrfToken ?? getSanctumXsrfCookie;
  const fetchFn =
    options?.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : undefined);

  return (channel: { name: string }) => {
    return {
      authorize: (
        socketId: string,
        callback: (error: Error | null, authData: BroadcastingAuthResponse | null) => void
      ) => {
        const bearerToken = getToken();
        const xsrfToken = getXsrfToken();

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        };

        if (bearerToken) {
          headers.Authorization = `Bearer ${bearerToken}`;
        }

        if (xsrfToken) {
          headers['X-XSRF-TOKEN'] = xsrfToken;
        }

        if (!fetchFn) {
          callback(new Error('Fetch API is not available in this environment.'), null);
          return;
        }

        fetchFn(authEndpoint, {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify({
            socket_id: socketId,
            channel_name: channel.name,
          }),
        })
          .then(async (response) => {
            if (!response.ok) {
              throw new Error(
                `Broadcasting auth failed with status ${response.status} for channel ${channel.name}`
              );
            }
            const data = (await response.json()) as BroadcastingAuthResponse;
            callback(null, data);
          })
          .catch((error: unknown) => {
            const errObj =
              error instanceof Error
                ? error
                : new Error('Reverb WebSocket channel authorization failed');
            callback(errObj, null);
          });
      },
    };
  };
}

/**
 * Initializes and configures a Laravel Echo instance using the `reverb` broadcaster and `pusher-js`.
 */
export function createEchoInstance(
  overrides?: Partial<EchoEnvConfig>
): Echo<'reverb'> {
  const config = resolveEchoEnvConfig(overrides);

  if (typeof window !== 'undefined') {
    window.Pusher = Pusher;
  }

  const echoInstance = new Echo({
    broadcaster: 'reverb',
    key: config.appKey,
    wsHost: config.wsHost,
    wsPort: config.wsPort,
    wssPort: config.wssPort,
    forceTLS: config.forceTLS,
    enabledTransports: ['ws', 'wss'],
    disableStats: true,
    authorizer: createSanctumEchoAuthorizer({
      authEndpoint: config.authEndpoint,
    }),
  });

  if (typeof window !== 'undefined') {
    window.Echo = echoInstance;
  }

  return echoInstance;
}

let sharedEchoInstance: Echo<'reverb'> | null = null;

/**
 * Returns the shared Laravel Echo singleton when live Reverb WebSocket mode is enabled,
 * or initializes it on demand.
 */
export function getEchoClient(forceInitialize = false): Echo<'reverb'> | null {
  if (sharedEchoInstance) {
    return sharedEchoInstance;
  }

  const config = resolveEchoEnvConfig();
  if (!config.liveSocketEnabled && !forceInitialize) {
    return null;
  }

  sharedEchoInstance = createEchoInstance(config);
  return sharedEchoInstance;
}

export default getEchoClient;
