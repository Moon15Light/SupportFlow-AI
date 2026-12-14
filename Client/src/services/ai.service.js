import api from './api.js';

export const aiService = {
  analyze: (ticketId) => api.post(`/ai/analyze/${ticketId}`),
  generateReply: (ticketId) => api.post(`/ai/generate-reply/${ticketId}`),
  approveReply: (ticketId, payload) => api.post(`/ai/approve-reply/${ticketId}`, payload),
  status: () => api.get('/ai/status'),
};

export default aiService;
