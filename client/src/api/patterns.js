import api from './axios';

/**
 * Fetch all 56 DSA patterns with problems and authenticated user progress.
 */
export const fetchPatterns = async (filters = {}) => {
  const params = {};
  if (filters.search) params.search = filters.search;
  if (filters.status && filters.status !== 'all') params.status = filters.status;
  if (filters.category && filters.category !== 'all') params.category = filters.category;
  if (filters.difficulty && filters.difficulty !== 'all') params.difficulty = filters.difficulty;
  if (filters.day) params.day = filters.day;
  if (filters.sort) params.sort = filters.sort;

  const response = await api.get('/patterns', { params });
  return response.data;
};

/**
 * Fetch aggregate pattern library statistics for Dashboard / Analytics.
 */
export const fetchPatternStats = async () => {
  const response = await api.get('/patterns/stats');
  return response.data;
};

/**
 * Fetch single pattern details, user notes, and problems.
 */
export const fetchPatternBySlug = async (slug) => {
  const response = await api.get(`/patterns/${slug}`);
  return response.data;
};

/**
 * Save user's editable pattern notes (explanation, whenToUse, coreIntuition, commonApproaches, personalNotes).
 */
export const savePatternNotes = async (slug, notesPayload) => {
  const response = await api.put(`/patterns/${slug}/notes`, notesPayload);
  return response.data;
};

/**
 * Update individual problem status or notes.
 */
export const updatePatternProblemProgress = async (problemId, payload) => {
  const response = await api.patch(`/patterns/problems/${problemId}/progress`, payload);
  return response.data;
};

/**
 * Fetch Phase 1 (45 days) and Phase 2 (45 days) learning trackers.
 */
export const fetchDailyTracker = async () => {
  const response = await api.get('/patterns/tracker');
  return response.data;
};

/**
 * Update a specific day in Phase 1 or Phase 2 tracker.
 */
export const updateDailyTrackerDay = async (phase, dayNumber, payload) => {
  const response = await api.patch(`/patterns/tracker/${phase}/${dayNumber}`, payload);
  return response.data;
};

/**
 * Fetch daily practice session bundle (scheduled day patterns, revision picks, mixed blind practice).
 */
export const fetchDailyPractice = async () => {
  const response = await api.get('/patterns/daily-practice');
  return response.data;
};
