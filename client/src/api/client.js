const DEFAULT_API_BASE = '/api/v1';

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getApiBaseUrl() {
  const configured = typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_BASE_URL
    : '';
  const trimmed = typeof configured === 'string' ? configured.trim().replace(/\/+$/, '') : '';
  return trimmed || DEFAULT_API_BASE;
}

export function buildApiUrl(path, query = {}) {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }

  const queryString = params.toString();
  return queryString ? `${base}${normalizedPath}?${queryString}` : `${base}${normalizedPath}`;
}

export async function apiRequest(path, { method = 'GET', query, headers = {}, body, signal, token, fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== 'function') {
    throw new ApiError('Fetch API is not available in this environment', { status: 0, code: 'FETCH_UNAVAILABLE' });
  }

  const url = buildApiUrl(path, query);
  const requestHeaders = {
    Accept: 'application/json',
    ...headers
  };

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const init = {
    method,
    headers: requestHeaders,
    signal
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  const response = await fetchImpl(url, init);
  let payload = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || (payload && payload.success === false)) {
    const message = payload?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, {
      status: response.status,
      code: payload?.code || 'REQUEST_FAILED',
      details: payload?.errors || null
    });
  }

  return payload;
}
