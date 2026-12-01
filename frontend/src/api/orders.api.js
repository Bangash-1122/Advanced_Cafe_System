import { api } from './axios.js';

export const ordersApi = {
  submitQrOrder: async (orderPayload) => {
    const res = await api.post('/orders/qr', orderPayload);
    return res.data.data;
  },
  submitWaiterOrder: async (orderPayload) => {
    const res = await api.post('/orders', orderPayload);
    return res.data.data;
  },
  getKdsOrders: async () => {
    const res = await api.get('/orders/kds');
    return res.data.data;
  },
  updateStatus: async (orderId, status) => {
    const res = await api.patch(`/orders/${orderId}/status`, { status });
    return res.data.data;
  },
  trackOrder: async (orderId) => {
    const res = await api.get(`/orders/track/${orderId}`);
    return res.data.data;
  },
  getAllOrders: async (filters = {}) => {
    const res = await api.get('/orders', { params: filters });
    return res.data.data;
  },
};
