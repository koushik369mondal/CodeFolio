import api from './axios';

/**
 * Fetch ranked leaderboard entries for a given period.
 * @param {{ period?: 'global'|'weekly'|'monthly', search?: string, page?: number, limit?: number }} params
 */
export const fetchLeaderboard = async ({ period = 'global', search = '', page = 1, limit = 20 } = {}) => {
  const response = await api.get('/leaderboard', {
    params: { period, search: search.trim() || undefined, page, limit },
  });
  return response.data;
};

/**
 * Fetch public coding statistics for a registered user (no email or private notes).
 * @param {string} userId
 */
export const fetchPublicProfile = async (userId) => {
  const response = await api.get(`/leaderboard/users/${encodeURIComponent(userId)}`);
  return response.data;
};
