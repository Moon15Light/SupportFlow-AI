import api from './api.js';

export const agentService = {
  list: () => api.get('/agents'),
  create: (payload) => api.post('/agents', payload),
  update: (id, payload) => api.put(`/agents/${id}`, payload),
  remove: (id) => api.delete(`/agents/${id}`),
};

export default agentService;
