import axios from 'axios';

/**
 * Resolves and normalizes the backend API base URL from Vite environment variables.
 * - Uses `import.meta.env.VITE_API_BASE_URL` when configured.
 * - Automatically strips trailing slashes and appends `/api` if omitted, so both
 *   `https://example.onrender.com` and `https://example.onrender.com/api` work cleanly.
 * - Falls back to `/api` in local development (proxied by Vite to port 5000).
 */
export function resolveApiBaseUrl(rawValue = import.meta.env.VITE_API_BASE_URL) {
  const trimmed = String(rawValue ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    if (import.meta.env.PROD && typeof window !== 'undefined') {
      console.warn(
        '[CodeFolio] VITE_API_BASE_URL is not set in this production build. ' +
          'API requests will fall back to same-origin "/api".'
      );
    }
    return '/api';
  }
  return /\/api$/i.test(trimmed) ? trimmed : `${trimmed}/api`;
}

export const API_BASE_URL = resolveApiBaseUrl();

/**
 * Centralized Axios instance used by every API module and auth flow.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 35000,
});

// Request interceptor to attach JWT token if present in localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to catch 401 Unauthorized (e.g. expired JWT)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      // Don't intercept credentials verification attempts
      const isAuthRequest =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/signup') ||
        requestUrl.includes('/auth/google') ||
        requestUrl.includes('/auth/forgot-password') ||
        requestUrl.includes('/auth/reset-password');

      if (!isAuthRequest) {
        localStorage.removeItem('token');
        window.dispatchEvent(new CustomEvent('auth-expired'));

        // Redirect to login if user is currently on an authenticated route
        const currentPath = window.location.pathname;
        if (currentPath !== '/login' && currentPath !== '/signup') {
          window.location.href = '/login?expired=true';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
