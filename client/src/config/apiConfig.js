export const DEFAULT_API_TIMEOUT_MS = 60000;

/**
 * Resolves the API base URL safely across local dev and production deployments.
 * - Explicit VITE_API_URL overrides default behavior (trailing slashes stripped).
 * - Local Vite dev defaults to http://localhost:5000.
 * - Production defaults to '' (same-origin relative `/api/...`, handled by Vercel rewrites).
 */
export const resolveApiBaseUrl = ({
  viteApiUrl = import.meta.env?.VITE_API_URL,
  isDev = Boolean(import.meta.env?.DEV),
} = {}) => {
  const configuredApiUrl = typeof viteApiUrl === 'string' ? viteApiUrl.trim() : '';
  if (configuredApiUrl) {
    return configuredApiUrl.replace(/\/+$/, '');
  }
  return isDev ? 'http://localhost:5000' : '';
};

/**
 * Resolves the Socket.IO server URL safely.
 * Prefers explicit VITE_SOCKET_URL or VITE_API_URL when configured, otherwise current origin.
 */
export const resolveSocketUrl = ({
  viteSocketUrl = import.meta.env?.VITE_SOCKET_URL,
  viteApiUrl = import.meta.env?.VITE_API_URL,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
} = {}) => {
  const explicitSocketUrl = typeof viteSocketUrl === 'string' ? viteSocketUrl.trim() : '';
  if (explicitSocketUrl) {
    return explicitSocketUrl.replace(/\/+$/, '');
  }
  const configuredApiUrl = typeof viteApiUrl === 'string' ? viteApiUrl.trim() : '';
  if (configuredApiUrl) {
    return configuredApiUrl.replace(/\/+$/, '');
  }
  return origin || '';
};

export const configureAxiosDefaults = (
  axiosInstance,
  {
    viteApiUrl = import.meta.env?.VITE_API_URL,
    isDev = Boolean(import.meta.env?.DEV),
    timeoutMs = DEFAULT_API_TIMEOUT_MS,
  } = {}
) => {
  axiosInstance.defaults.baseURL = resolveApiBaseUrl({ viteApiUrl, isDev });
  axiosInstance.defaults.timeout = timeoutMs;
  return axiosInstance;
};
