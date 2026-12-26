import api from './axios';

/**
 * Fetch all active learning sheets with user-specific progress.
 */
export const fetchSheets = async () => {
  const response = await api.get('/sheets');
  return response.data;
};

/**
 * Fetch a single sheet by slug.
 */
export const fetchSheetBySlug = async (slug) => {
  const response = await api.get(`/sheets/${slug}`);
  return response.data;
};
