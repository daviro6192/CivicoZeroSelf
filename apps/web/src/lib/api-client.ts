'use client';

const API_BASE = '/api/v1';

interface ApiError {
  statusCode: number;
  code?: string;
  message: string | string[];
}

interface TokenResponse {
  accessToken: string;
}

interface ApiOptions extends RequestInit {
  silent?: boolean;
}

class ApiClientError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public rawMessage?: string | string[],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

// localStorage key holding the condomino's selected building for the /connect portal.
export const CONNECT_BUILDING_STORAGE_KEY = 'connect-building-id';

let accessToken: string | null = typeof window !== 'undefined' ? (localStorage.getItem('accessToken') ?? null) : null;
let refreshPromise: Promise<string> | null = null;
// Currently selected building id, injected as the `x-building-id` header on every request.
let currentBuildingId: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('accessToken', token);
    } else {
      localStorage.removeItem('accessToken');
    }
  }
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setCurrentBuildingId(id: string | null): void {
  currentBuildingId = id;
}

export function getCurrentBuildingId(): string | null {
  return currentBuildingId;
}

// Injects the auth token and the current building id (when set) into a headers object.
function withAuthHeaders(headers: Record<string, string>): Record<string, string> {
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }
  if (currentBuildingId) {
    headers['x-building-id'] = currentBuildingId;
  }
  return headers;
}

async function refreshAccessToken(): Promise<string> {
  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });

  if (!res.ok) {
    setAccessToken(null);
    throw new ApiClientError(401, 'REFRESH_TOKEN_INVALID', 'Refresh failed');
  }

  const data = (await res.json()) as TokenResponse;
  setAccessToken(data.accessToken);
  return data.accessToken;
}

function isErrorCode(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z][A-Z0-9_]*$/.test(value);
}

function buildApiError(status: number, body: Partial<ApiError>): ApiClientError {
  const codeFromMessage = isErrorCode(body.message) ? body.message : null;
  const code = body.code ?? codeFromMessage ?? 'UNKNOWN';
  const message = Array.isArray(body.message) ? body.message.join(', ') : (body.message ?? `HTTP ${String(status)}`);
  return new ApiClientError(status, code, message, body.message);
}

async function handleErrorResponse(res: Response, silent: boolean): Promise<never> {
  const body = (await res.json().catch(() => ({}))) as Partial<ApiError>;
  const error = buildApiError(res.status, body);
  if (!silent) {
    emitPlanError(error);
    emitApiError(error);
  }
  throw error;
}

// Some handlers return void, which Nest answers with 200 and an empty body.
// res.json() throws on an empty body, so parse defensively instead.
async function parseOkResponse<T>(res: Response): Promise<T> {
  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

async function doFetch<T>(
  path: string,
  options: RequestInit,
  headers: Record<string, string>,
  silent: boolean,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: 'include' });

  if (res.status === 401) {
    if (!refreshPromise) {
      refreshPromise = refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
    }
    try {
      const newToken = await refreshPromise;
      headers['Authorization'] = `Bearer ${newToken}`;
      return await doFetchDirect<T>(path, options, headers, silent);
    } catch (err) {
      if (err instanceof ApiClientError && err.code !== 'REFRESH_TOKEN_INVALID') {
        throw err;
      }
      const expired = new ApiClientError(401, 'TOKEN_EXPIRED', 'Session expired');
      if (!silent) {
        emitApiError(expired);
      }
      throw expired;
    }
  }

  if (!res.ok) {
    return handleErrorResponse(res, silent);
  }

  return parseOkResponse<T>(res);
}

async function doFetchDirect<T>(
  path: string,
  options: RequestInit,
  headers: Record<string, string>,
  silent: boolean,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: 'include' });
  if (!res.ok) {
    return handleErrorResponse(res, silent);
  }
  return parseOkResponse<T>(res);
}

function emitPlanError(error: ApiClientError): void {
  if (typeof window === 'undefined' || error.statusCode !== 403) {
    return;
  }
  if (error.code === 'PLAN_FEATURE_LOCKED' || error.code === 'PLAN_UPGRADE_REQUIRED') {
    window.dispatchEvent(new CustomEvent('plan:feature-locked', { detail: error }));
  } else if (error.code === 'PLAN_LIMIT_REACHED') {
    window.dispatchEvent(new CustomEvent('plan:limit-reached', { detail: error }));
  }
}

function emitApiError(error: ApiClientError): void {
  if (typeof window === 'undefined') {
    return;
  }
  // Plan errors hanno il loro listener dedicato, non duplichiamo il toast.
  if (
    error.code === 'PLAN_FEATURE_LOCKED' ||
    error.code === 'PLAN_UPGRADE_REQUIRED' ||
    error.code === 'PLAN_LIMIT_REACHED'
  ) {
    return;
  }
  window.dispatchEvent(new CustomEvent('api:error', { detail: error }));
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { silent = false, ...init } = options;
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  const headers = withAuthHeaders({
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(init.headers as Record<string, string>),
  });
  return doFetch<T>(path, init, headers, silent);
}

export async function apiDownload(path: string, filename: string): Promise<void> {
  const headers = withAuthHeaders({});
  const res = await fetch(`${API_BASE}${path}`, { headers });
  if (!res.ok) {
    const error = new ApiClientError(res.status, 'DOWNLOAD_FAILED', 'Download failed');
    emitApiError(error);
    throw error;
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function apiBlobUrl(path: string): Promise<string> {
  const headers = withAuthHeaders({});
  const res = await fetch(`${API_BASE}${path}`, { headers });
  if (!res.ok) {
    const error = new ApiClientError(res.status, 'DOWNLOAD_FAILED', 'Download failed');
    emitApiError(error);
    throw error;
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

async function extractErrorCode(res: Response): Promise<{ code: string; message: string }> {
  try {
    const payload = (await res.clone().json()) as { message?: unknown; code?: unknown; error?: unknown };
    const raw = payload.code ?? payload.message ?? payload.error;
    if (typeof raw === 'string' && raw.length > 0) {
      return { code: raw, message: raw };
    }
    if (Array.isArray(raw) && typeof raw[0] === 'string') {
      return { code: raw[0], message: raw[0] };
    }
  } catch {
    // not JSON
  }
  return { code: 'DOWNLOAD_FAILED', message: 'Download failed' };
}

export async function apiPostDownload(path: string, body: unknown, filename: string): Promise<void> {
  const headers = withAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const { code, message } = await extractErrorCode(res);
    const error = new ApiClientError(res.status, code, message);
    emitApiError(error);
    throw error;
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export { ApiClientError };
