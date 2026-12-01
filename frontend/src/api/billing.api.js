import { api } from './axios.js';

export const billingApi = {
  getTableBilling: async (tableNumber) => {
    const res = await api.get(`/billing/table/${tableNumber}`);
    return res.data.data;
  },
  payOrder: async (orderId, paymentMethod) => {
    const res = await api.post(`/billing/orders/${orderId}/pay`, { paymentMethod });
    return res.data.data;
  },
  getTodaySummary: async () => {
    const res = await api.get('/billing/day-closing/today');
    return res.data.data;
  },
  submitDayClosing: async (payload) => {
    const res = await api.post('/billing/day-closing', payload);
    return res.data.data;
  },
  getDayClosingsHistory: async () => {
    const res = await api.get('/billing/day-closing/history');
    return res.data.data;
  },
};
