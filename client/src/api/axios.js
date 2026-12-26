import axios from 'axios';

/**
 * Resolves and normalizes the backend API base URL from Vite environment variables.
 * - Uses `import.meta.env.VITE_API_BASE_URL` when configured.
 * - Strips trailing slashes and appends `/api` if omitted, so both
 *   `https://example.onrender.com` and `https://example.onrender.com/api` work cleanly.
 * - Falls back to `/api` (handled by Vite proxy in dev, or Vercel rewrite proxy in prod).
 */
export function resolveApiBaseUrl(rawValue = import.meta.env.VITE_API_BASE_URL) {
  const trimmed = String(rawValue ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    if (import.meta.env.PROD && typeof window !== 'undefined') {
      console.warn(
        '[CodeFolio] VITE_API_BASE_URL is not set; using same-origin "/api" proxy.'
      );
    }
    return '/api';
  }
  if (/\/api$/i.test(trimmed)) {
    if (import.meta.env.PROD && trimmed === '/api' && typeof window !== 'undefined') {
      console.warn(
        '[CodeFolio] VITE_API_BASE_URL is set to relative "/api". Set it to your backend origin in Vercel for direct calls.'
      );
    }
    return trimmed;
  }
  return `${trimmed}/api`;
}

export const API_BASE_URL = resolveApiBaseUrl();
export const API_ROOT_URL = API_BASE_URL.replace(/\/api$/i, '');

/**
 * Centralized Axios instance used by every API module and auth flow.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000, // Generous timeout to handle Render free-tier cold starts gracefully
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
      const isAuthRequest =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/signup') ||
        requestUrl.includes('/auth/google') ||
        requestUrl.includes('/auth/forgot-password') ||
        requestUrl.includes('/auth/reset-password');

      if (!isAuthRequest) {
        localStorage.removeItem('token');
        window.dispatchEvent(new CustomEvent('auth-expired'));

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
