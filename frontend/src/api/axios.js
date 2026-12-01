import axios from 'axios';
import { toast } from 'sonner';

export const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cafe_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || error.message;

    if (status === 401) {
      toast.error('Session expired. Please log in again.');
      localStorage.removeItem('cafe_token');
      localStorage.removeItem('cafe_user');
      if (!window.location.pathname.startsWith('/qr') && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    } else if (status === 429) {
      toast.warning('Rate limit reached', { description: message });
    } else if (status >= 400 && status < 500) {
      toast.error('Action failed', { description: message });
    } else if (status >= 500) {
      toast.error('Server error', { description: 'Please try again momentarily.' });
    }

    return Promise.reject(error);
  }
);
