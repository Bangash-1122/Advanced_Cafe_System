import { api } from './axios.js';

export const financeApi = {
  getExpenses: async (category) => {
    const res = await api.get('/finance/expenses', { params: { category } });
    return res.data.data;
  },
  createExpense: async (data) => {
    const res = await api.post('/finance/expenses', data);
    return res.data.data;
  },
  getVendors: async () => {
    const res = await api.get('/finance/vendors');
    return res.data.data;
  },
  getNearbyVendors: async (lng, lat, maxDistance = 25000) => {
    const res = await api.get('/finance/vendors/nearby', { params: { lng, lat, maxDistance } });
    return res.data.data;
  },
  createVendor: async (data) => {
    const res = await api.post('/finance/vendors', data);
    return res.data.data;
  },
  payVendor: async (vendorId, payload) => {
    const res = await api.post(`/finance/vendors/${vendorId}/pay`, payload);
    return res.data.data;
  },
  getLiveTracking: async () => {
    const res = await api.get('/finance/tracking/live');
    return res.data.data;
  },
  updateDriverLocation: async (driverId, payload) => {
    const res = await api.patch(`/finance/drivers/${driverId}/location`, payload);
    return res.data.data;
  },
  getMonthlyReport: async (year, month) => {
    const res = await api.get('/finance/reports/monthly', { params: { year, month } });
    return res.data.data;
  },
  getDashboardAnalytics: async () => {
    const res = await api.get('/finance/analytics/dashboard');
    return res.data.data;
  },
};
