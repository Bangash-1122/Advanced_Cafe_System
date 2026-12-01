import { api } from './axios.js';

export const rolesApi = {
  getMatrix: async () => {
    const res = await api.get('/roles/matrix');
    return res.data.data;
  },

  updateMatrix: async (role, permissions) => {
    const res = await api.put('/roles/matrix', { role, permissions });
    return res.data;
  },

  getStaff: async () => {
    const res = await api.get('/roles/staff');
    return res.data.data;
  },

  changeRole: async (id, role) => {
    const res = await api.patch(`/roles/staff/${id}/role`, { role });
    return res.data;
  },

  toggleStatus: async (id) => {
    const res = await api.patch(`/roles/staff/${id}/status`);
    return res.data;
  },

  createStaff: async (payload) => {
    const res = await api.post('/roles/staff', payload);
    return res.data;
  },
};
