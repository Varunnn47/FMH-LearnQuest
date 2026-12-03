const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1').replace(
  /\/$/,
  ''
);
const REFRESH_TOKEN_KEY = 'lq_refresh_token';

let accessToken = null;
let refreshPromise = null;
let memoryRefreshToken = null;
const inFlightGetRequests = new Map();
const inFlightMutations = new Map();

export class ApiError extends Error {
  constructor(message, { status, code, field } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

export function getRefreshToken() {
  try {
    return sessionStorage.getItem(REFRESH_TOKEN_KEY) || memoryRefreshToken;
  } catch {
    return memoryRefreshToken;
  }
}

function saveTokens(tokens) {
  accessToken = tokens.access_token;
  memoryRefreshToken = tokens.refresh_token;
  try {
    sessionStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
  } catch {
    memoryRefreshToken = tokens.refresh_token;
  }
}

export function clearSession() {
  accessToken = null;
  memoryRefreshToken = null;
  try {
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    memoryRefreshToken = null;
  }
}

function timezoneHeader() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

async function decodeResponse(response) {
  if (response.status === 204) return null;
  let body;
  try {
    body = await response.json();
  } catch {
    throw new ApiError('The server returned an invalid response.', { status: response.status });
  }
  if (!response.ok) {
    const error = body?.error || {};
    throw new ApiError(error.message || `Request failed (${response.status}).`, {
      status: response.status,
      code: error.code,
      field: error.field,
    });
  }
  return body;
}

function rawRequest(path, options = {}, token = null) {
  const method = options.method || 'GET';
  const key = method === 'GET' ? `${token || ''}:${path}` : null;
  if (key && inFlightGetRequests.has(key)) return inFlightGetRequests.get(key);

  const headers = new Headers(options.headers || {});
  headers.set('X-Timezone', timezoneHeader());
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const request = fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  }).then(decodeResponse);

  if (!key) return request;
  inFlightGetRequests.set(key, request);
  return request.finally(() => {
    if (inFlightGetRequests.get(key) === request) inFlightGetRequests.delete(key);
  });
}

export async function refreshAuthSession() {
  if (!refreshPromise) {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      throw new ApiError('Your session has expired. Please log in again.', { status: 401 });
    }

    refreshPromise = rawRequest('/auth/refresh', {
      method: 'POST',
      body: { refresh_token: refreshToken },
    })
      .then((session) => {
        saveTokens(session.tokens);
        window.dispatchEvent(new CustomEvent('lq:session-refreshed', { detail: session }));
        return session;
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 401) {
          clearSession();
          window.dispatchEvent(new Event('lq:session-expired'));
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function performApiRequest(path, options = {}) {
  const requiresAuth = options.auth !== false;
  const requestOptions = { ...options };
  delete requestOptions.auth;

  if (!requiresAuth) return rawRequest(path, requestOptions);

  const requestToken = accessToken;
  try {
    return await rawRequest(path, requestOptions, requestToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;

    if (accessToken && accessToken !== requestToken) {
      return rawRequest(path, requestOptions, accessToken);
    }
    const session = await refreshAuthSession();
    return rawRequest(path, requestOptions, session.tokens.access_token);
  }
}

export function apiRequest(path, options = {}) {
  const method = options.method || 'GET';
  if (method === 'GET') return performApiRequest(path, options);

  const key = `${accessToken || ''}:${method}:${path}:${JSON.stringify(options.body ?? null)}`;
  if (inFlightMutations.has(key)) return inFlightMutations.get(key);
  const request = performApiRequest(path, options);
  inFlightMutations.set(key, request);
  return request.finally(() => {
    if (inFlightMutations.get(key) === request) inFlightMutations.delete(key);
  });
}

export function establishSession(session) {
  saveTokens(session.tokens);
}

export function discardPrototypeAuthData() {
  try {
    localStorage.removeItem('lq_users');
    localStorage.removeItem('lq_session');
  } catch {
    // The old prototype data is inaccessible when browser storage is disabled.
  }
}
