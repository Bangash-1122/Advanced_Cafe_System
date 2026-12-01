import { api } from './axios.js';

export const authApi = {
  login: async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    return res.data;
  },
  logout: async () => {
    const res = await api.post('/auth/logout');
    return res.data;
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  getUsers: async () => {
    const res = await api.get('/auth/users');
    return res.data.data;
  },
  createUser: async (userData) => {
    const res = await api.post('/auth/users', userData);
    return res.data.data;
  },
  updateUser: async (id, updates) => {
    const res = await api.put(`/auth/users/${id}`, updates);
    return res.data.data;
  },
  deleteUser: async (id) => {
    const res = await api.delete(`/auth/users/${id}`);
    return res.data;
  },
};
