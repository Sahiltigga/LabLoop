/**
 * LabLoop Native Fetch API Service
 * Supports in-memory JWT access tokens, HttpOnly refresh token cookies,
 * single-flight automatic token refresh on 401, and standard error parsing.
 */

const BASE_URL = (
  import.meta.env.VITE_API_URL || '/api'
).replace(/\/+$/, '');

// Endpoints that must never trigger automatic token refresh on 401
const AUTH_NO_REFRESH_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
];

// In-memory access token storage (never stored in localStorage/sessionStorage)
let inMemoryAccessToken = null;
let refreshInFlightPromise = null;
let authHandlers = {
  onTokenRefreshed: null,
  onAuthFailure: null,
};

export const setAccessToken = (token) => {
  inMemoryAccessToken = token || null;
};

export const getAccessToken = () => inMemoryAccessToken;

export const clearAccessToken = () => {
  inMemoryAccessToken = null;
};

export const setAuthHandlers = ({ onTokenRefreshed, onAuthFailure }) => {
  authHandlers = {
    onTokenRefreshed: onTokenRefreshed || null,
    onAuthFailure: onAuthFailure || null,
  };
};

/**
 * Helper to build query parameter strings safely
 */
const buildQueryString = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.append(key, value);
    }
  });
  const queryString = query.toString();
  return queryString ? `?${queryString}` : '';
};

const parseResponseBody = async (response) => {
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return await response.json();
  }
  const text = await response.text();
  return { message: text };
};

/**
 * Single-flight refresh call: concurrent expired requests await the same
 * refresh operation instead of triggering multiple token rotations.
 */
export const refreshSessionOnce = async () => {
  if (refreshInFlightPromise) {
    return refreshInFlightPromise;
  }

  refreshInFlightPromise = (async () => {
    const response = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });

    const data = await parseResponseBody(response);

    if (!response.ok || !data?.accessToken) {
      clearAccessToken();
      const err = new Error(
        data?.message || 'Session expired. Please sign in again.'
      );
      err.status = response.status;
      throw err;
    }

    setAccessToken(data.accessToken);
    if (authHandlers.onTokenRefreshed) {
      authHandlers.onTokenRefreshed(data.accessToken, data.user);
    }
    return data;
  })();

  try {
    return await refreshInFlightPromise;
  } finally {
    refreshInFlightPromise = null;
  }
};

/**
 * Base fetch wrapper with JWT Authorization header, credentialed cookies,
 * automatic single-flight refresh on 401, and standard error parsing.
 */
const request = async (endpoint, options = {}) => {
  const { _retry = false, headers: customHeaders = {}, ...restOptions } = options;
  const method = restOptions.method || 'GET';

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(inMemoryAccessToken
      ? { Authorization: `Bearer ${inMemoryAccessToken}` }
      : {}),
    ...customHeaders,
  };

  const config = {
    ...restOptions,
    credentials: 'include',
    headers,
  };

  const perfStart = performance.now();
  console.debug(`[api] ${method} ${endpoint} - starting`);

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, config);

    // Attempt automatic silent refresh once on 401 for protected endpoints
    const isAuthBypassEndpoint = AUTH_NO_REFRESH_ENDPOINTS.some((path) =>
      endpoint.startsWith(path)
    );

    if (response.status === 401 && !_retry && !isAuthBypassEndpoint) {
      try {
        await refreshSessionOnce();
        console.debug(`[api] ${method} ${endpoint} - retry after refresh`);
        return await request(endpoint, { ...options, _retry: true });
      } catch (refreshErr) {
        clearAccessToken();
        if (authHandlers.onAuthFailure) {
          authHandlers.onAuthFailure();
        }
        throw refreshErr;
      }
    }

    const data = await parseResponseBody(response);

    console.debug(`[api] ${method} ${endpoint} - completed in`, performance.now() - perfStart, 'ms', response.ok ? 'OK' : `HTTP ${response.status}`);

    if (!response.ok) {
      const errorMessage =
        data?.message ||
        `Request failed with HTTP status ${response.status} (${response.statusText})`;
      const error = new Error(errorMessage);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    console.error(`[api] ${method} ${endpoint} - failed after`, performance.now() - perfStart, 'ms', error.message);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      console.error('[Fetch API Network Error]: Server might be offline or CORS blocked.');
      throw new Error(
        'Unable to connect to LabLoop server. Please check your backend connection.'
      );
    }
    throw error;
  }
};

export const api = {
  get: (endpoint, params) =>
    request(`${endpoint}${buildQueryString(params)}`, { method: 'GET' }),

  post: (endpoint, body) =>
    request(endpoint, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  put: (endpoint, body) =>
    request(endpoint, {
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  patch: (endpoint, body) =>
    request(endpoint, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  delete: (endpoint) =>
    request(endpoint, {
      method: 'DELETE',
    }),
};

export default api;
