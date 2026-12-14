import api from './api.js';

export const dashboardService = {
  stats: () => api.get('/dashboard/stats'),
  charts: () => api.get('/dashboard/charts'),
  overview: () => api.get('/dashboard/overview'),
};

export default dashboardService;
