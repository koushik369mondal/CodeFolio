import api from './axios';

/**
 * Fetch all compiler-ready problems with optional query params (search, difficulty, topic)
 */
export const fetchCompilerProblems = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const url = query ? `/compiler/problems?${query}` : '/compiler/problems';
  const response = await api.get(url);
  return response.data;
};

/**
 * Fetch a single compiler problem with sanitized testcases and starter templates
 */
export const fetchCompilerProblemById = async (id) => {
  const response = await api.get(`/compiler/problems/${id}`);
  return response.data;
};

/**
 * Run code against custom stdin or sample test cases
 */
export const runCompilerCode = async ({ code, language, stdin }) => {
  const response = await api.post('/compiler/run', { code, language, stdin });
  return response.data;
};

/**
 * Submit solution against all test cases, persist submission and update status
 */
export const submitCompilerSolution = async ({ problemId, code, language }) => {
  const response = await api.post('/compiler/submit', { problemId, code, language });
  return response.data;
};

/**
 * Fetch submission history for a problem
 */
export const fetchProblemSubmissions = async (problemId) => {
  const response = await api.get(`/compiler/submissions/${problemId}`);
  return response.data;
};

/**
 * Save in-progress code draft
 */
export const saveCodeDraft = async (problemId, language, code) => {
  const response = await api.post(`/compiler/draft/${problemId}`, { language, code });
  return response.data;
};

/**
 * Fetch Placement Practice DSA questions with search, difficulty, company, status, and progress metrics
 */
export const fetchPlacementProblems = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const url = query ? `/compiler/placement/problems?${query}` : '/compiler/placement/problems';
  const response = await api.get(url);
  return response.data;
};

/**
 * Import or re-sync Placement Practice questions from CSV content or Google Sheet URL
 */
export const importPlacementCSV = async ({ csvContent, sheetUrl, overwriteStatus = false }) => {
  const response = await api.post('/compiler/placement/import-csv', {
    csvContent,
    sheetUrl,
    overwriteStatus,
  });
  return response.data;
};

/**
 * Update a placement problem's practice status or bookmark
 */
export const updatePlacementProblemStatus = async (problemId, { status, bookmarked }) => {
  const response = await api.patch(`/compiler/placement/problems/${problemId}/status`, {
    status,
    bookmarked,
  });
  return response.data;
};

