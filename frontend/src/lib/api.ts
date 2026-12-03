import {
  getSanctumBearerToken,
  getSanctumXsrfCookie,
  resolveEchoEnvConfig,
} from './echo';

export interface ApiErrorPayload {
  message?: string;
  errors?: Record<string, string[]>;
}

/**
 * Returns true if the token belongs to the local offline UI preview mode.
 */
export function isDemoToken(token?: string | null): boolean {
  return Boolean(token && token.startsWith('demo|'));
}

/**
 * Resolves the Laravel backend API origin (falls back to localhost:8000 in dev if unset).
 */
export function getApiBaseUrl(): string {
  const { apiBaseUrl } = resolveEchoEnvConfig();
  if (apiBaseUrl) {
    return apiBaseUrl;
  }
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    return 'http://localhost:8000';
  }
  return '';
}

/**
 * Builds shared authentication headers without forcing a Content-Type header.
 */
function buildAuthHeaders(): Record<string, string> {
  const token = getSanctumBearerToken();
  const xsrf = getSanctumXsrfCookie();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  if (token && !isDemoToken(token)) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (xsrf) {
    headers['X-XSRF-TOKEN'] = xsrf;
  }

  return headers;
}

/**
 * Fetches Sanctum's CSRF cookie prior to stateful or authentication requests.
 */
export async function ensureSanctumCsrfCookie(): Promise<void> {
  const baseUrl = getApiBaseUrl();
  await fetch(`${baseUrl}/sanctum/csrf-cookie`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  });
}

/**
 * Executes an authenticated JSON request against the Laravel API.
 */
export async function apiJsonRequest<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T }> {
  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...buildAuthHeaders(),
    ...(options.headers as Record<string, string> | undefined),
  };

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  const data = (await response.json().catch(() => ({}))) as T;
  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}

/**
 * Uploads multipart FormData (file attachments) to Laravel using Sanctum auth headers.
 */
export async function apiFormUpload<T = unknown>(
  path: string,
  formData: FormData
): Promise<{ ok: boolean; status: number; data: T }> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: buildAuthHeaders(),
    body: formData,
  });

  const data = (await response.json().catch(() => ({}))) as T;
  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}

/**
 * Downloads a protected attachment blob via Sanctum authentication.
 */
export async function apiDownloadBlob(path: string): Promise<Blob> {
  const baseUrl = getApiBaseUrl();
  const targetUrl = path.startsWith('/api/') ? `${baseUrl}${path}` : path;

  const response = await fetch(targetUrl, {
    method: 'GET',
    credentials: 'include',
    headers: buildAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Attachment download failed (${response.status})`);
  }

  return response.blob();
}
