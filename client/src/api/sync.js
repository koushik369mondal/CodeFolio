import api from './axios';

export const getDiscoveryStatus = async () => {
  const response = await api.get('/sync/discovery');
  return response.data;
};

export const completeOnboarding = async (skipped = false) => {
  const response = await api.post('/sync/onboarding/complete', { skipped });
  return response.data;
};

export const getSyncStatus = async () => {
  const response = await api.get('/sync/status');
  return response.data;
};

export const getCombinedStats = async () => {
  const response = await api.get('/sync/combined-stats');
  return response.data;
};

export const connectPlatform = async (platform, handle) => {
  const response = await api.post('/sync/connect', { platform, handle });
  return response.data;
};

export const disconnectPlatform = async (platform) => {
  const response = await api.post('/sync/disconnect', { platform });
  return response.data;
};

export const syncPlatform = async (platform) => {
  const response = await api.post(`/sync/${platform}`);
  return response.data;
};

export const syncAllPlatforms = async () => {
  const response = await api.post('/sync/all');
  return response.data;
};

export const batchImportPlatform = async (platform, items) => {
  const response = await api.post('/sync/batch-import', { platform, items });
  return response.data;
};
