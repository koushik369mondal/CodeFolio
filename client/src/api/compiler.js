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
