import { api } from './axios.js';

export const menuApi = {
  getMenu: async (isPublic = true) => {
    const res = await api.get('/menu', { params: { public: isPublic } });
    return res.data.data;
  },
  createMenuItem: async (itemData) => {
    const res = await api.post('/menu', itemData);
    return res.data.data;
  },
  updateMenuItem: async (id, updates) => {
    const res = await api.patch(`/menu/${id}`, updates);
    return res.data.data;
  },
};
