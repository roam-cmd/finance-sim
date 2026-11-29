const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000'
).replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

let unauthorizedHandler: (() => void) | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function setUnauthorizedHandler(fn: (() => void) | null): void {
  unauthorizedHandler = fn;
}

interface ValidationErrorItem {
  msg?: string;
  loc?: Array<string | number>;
}

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      detail?: string | ValidationErrorItem[];
    };
    if (typeof data.detail === 'string') {
      return data.detail;
    }
    if (Array.isArray(data.detail) && data.detail.length > 0) {
      return data.detail
        .map((item) => {
          const rawMsg = (item.msg ?? 'Invalid value').replace(
            /^value error,\s*/i,
            '',
          );
          const field = item.loc?.slice(-1)[0];
          if (!field) return rawMsg;
          const fieldStr = String(field);
          if (rawMsg.toLowerCase().startsWith(fieldStr.toLowerCase())) {
            return rawMsg;
          }
          const prettyField =
            fieldStr.charAt(0).toUpperCase() + fieldStr.slice(1);
          return `${prettyField}: ${rawMsg}`;
        })
        .join('; ');
    }
  } catch {
    // Non-JSON error response
  }
  return response.statusText || `Request failed with status ${response.status}`;
}

async function attemptTokenRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export interface ApiFetchOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { skipAuthRefresh = false, headers: customHeaders, body, ...rest } = options;

  const headers = new Headers(customHeaders);
  if (typeof body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    body,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  const isAuthEndpoint =
    path === '/auth/login' ||
    path === '/auth/refresh' ||
    path === '/auth/logout';

  if (response.status === 401 && !skipAuthRefresh && !isAuthEndpoint) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return apiFetch<T>(path, { ...options, skipAuthRefresh: true });
    }
    unauthorizedHandler?.();
    const detail = await parseErrorDetail(response);
    throw new ApiError(401, detail);
  }

  if (!response.ok) {
    const detail = await parseErrorDetail(response);
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
