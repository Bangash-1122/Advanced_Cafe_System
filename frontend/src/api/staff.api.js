import { api } from './axios.js';

export const staffApi = {
  getStaff: async () => {
    const res = await api.get('/staff');
    return res.data.data;
  },
  markAttendance: async (staffId, data) => {
    const res = await api.post(`/staff/${staffId}/attendance`, data);
    return res.data.data;
  },
  addAdvance: async (staffId, amount) => {
    const res = await api.post(`/staff/${staffId}/advance`, { amount });
    return res.data.data;
  },
  markPayrollPaid: async (staffId) => {
    const res = await api.patch(`/staff/${staffId}/payroll`);
    return res.data.data;
  },
};

export const tablesApi = {
  getTables: async () => {
    const res = await api.get('/tables');
    return res.data.data;
  },
  getTableByCode: async (tableNumber) => {
    const res = await api.get(`/tables/${tableNumber}`);
    return res.data.data;
  },
  updateStatus: async (tableId, status) => {
    const res = await api.patch(`/tables/${tableId}/status`, { status });
    return res.data.data;
  },
};
