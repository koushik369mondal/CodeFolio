import api, { API_ROOT_URL } from './axios';

/**
 * Check backend API health status (calls backend root `/` when a full origin is configured,
 * otherwise `/api/health` through the dev/Vercel proxy).
 */
export const checkApiHealth = async () => {
  if (API_ROOT_URL) {
    const response = await fetch(`${API_ROOT_URL}/`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error(`Health check failed (HTTP ${response.status})`);
    }
    return response.json();
  }
  const response = await api.get('/health');
  return response.data;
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

