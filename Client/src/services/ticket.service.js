import api from './api.js';

const clean = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') out[k] = v;
  });
  return out;
};

export const ticketService = {
  list: (params) => api.get('/tickets', { params: clean(params) }),
  get: (id) => api.get(`/tickets/${id}`),
  create: (payload) => api.post('/tickets', payload),
  update: (id, payload) => api.put(`/tickets/${id}`, payload),
  remove: (id) => api.delete(`/tickets/${id}`),
  assign: (id, assignedTo) => api.patch(`/tickets/${id}/assign`, { assignedTo }),
  setStatus: (id, status) => api.patch(`/tickets/${id}/status`, { status }),
  setPriority: (id, priority) => api.patch(`/tickets/${id}/priority`, { priority }),
  messages: (id) => api.get(`/tickets/${id}/messages`),
  addMessage: (id, message) => api.post(`/tickets/${id}/messages`, { message }),
  activity: (id) => api.get(`/tickets/${id}/activity`),
};

export default ticketService;
