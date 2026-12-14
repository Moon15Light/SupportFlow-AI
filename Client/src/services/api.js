import axios from 'axios';

/**
 * Axios instance.
 *
 * Local dev:   VITE_API_URL is empty → requests go to `/api` and the Vite dev
 *              server proxies them to Express (see vite.config.js).
 * Production:  set VITE_API_URL to the deployed backend, e.g.
 *              https://supportflow-api.onrender.com/api
 */
const baseURL = import.meta.env.VITE_API_URL?.trim()
  ? import.meta.env.VITE_API_URL.trim().replace(/\/$/, '')
  : '/api';

export const TOKEN_KEY = 'supportflow_token';
export const USER_KEY = 'supportflow_user';

export const api = axios.create({
  baseURL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Unwrap `{ success, data }` envelopes and normalise errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const payload = error.response?.data?.error;

    // Expired / invalid session → clear storage and bounce to login
    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login');
      }
    }

    const apiError = new Error(
      payload?.message ||
        (error.code === 'ECONNABORTED'
          ? 'The request timed out. Please try again.'
          : error.message === 'Network Error'
            ? 'Cannot reach the server. Is the backend running?'
            : 'Something went wrong. Please try again.'),
    );
    apiError.status = status;
    apiError.code = payload?.code || 'UNKNOWN';
    apiError.details = payload?.details;
    return Promise.reject(apiError);
  },
);

export default api;
