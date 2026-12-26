import api, { API_ROOT_URL } from './axios';

/**
 * Check backend API health status (calls backend root `/` when a full origin is configured,
 * otherwise `/api/health` through the dev proxy).
 * Strictly validates HTTP 2xx, JSON content-type, and `{ success: true }`.
 *
 * @param {Object} [options]
 * @param {AbortSignal} [options.signal] - Optional external abort signal for unmount cleanup
 * @param {number} [options.timeoutMs=60000] - Request timeout (generous default for Render cold starts)
 */
export const checkApiHealth = async ({ signal, timeoutMs = 60000 } = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();

  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    let data;
    if (API_ROOT_URL) {
      const response = await fetch(`${API_ROOT_URL}/`, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`Health check failed (HTTP ${response.status})`);
      }
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Unexpected non-JSON health response');
      }
      data = await response.json();
    } else {
      const response = await api.get('/health', {
        signal: controller.signal,
        timeout: timeoutMs,
        headers: { 'Cache-Control': 'no-cache' },
      });
      data = response.data;
    }

    if (!data || data.success !== true) {
      throw new Error('Backend health endpoint returned an invalid response');
    }
    return data;
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
};

/**
 * Update user display name
 * @param {Object} data { name: string }
 */
export const updateProfile = async (data) => {
  const response = await api.put('/auth/profile', data);
  return response.data;
};

/**
 * Change authenticated user's password
 * @param {Object} data { currentPassword: string, newPassword: string }
 */
export const changePassword = async (data) => {
  const response = await api.put('/auth/change-password', data);
  return response.data;
};

/**
 * Request password reset code
 * @param {string} email
 */
export const forgotPassword = async (email) => {
  const response = await api.post('/auth/forgot-password', { email });
  return response.data;
};

/**
 * Reset password using verification code
 * @param {Object} data { email: string, resetCode: string, newPassword: string }
 */
export const resetPassword = async (data) => {
  const response = await api.post('/auth/reset-password', data);
  return response.data;
};

/**
 * Fetch user target goals, target companies, and today/week live progress
 */
export const fetchGoals = async () => {
  const response = await api.get('/auth/goals');
  return response.data;
};

/**
 * Update user practice goals and interview date
 * @param {Object} data { dailyTarget, weeklyTarget, targetCompanies, targetInterviewDate }
 */
export const updateGoals = async (data) => {
  const response = await api.put('/auth/goals', data);
  return response.data;
};

