import { api } from './axios.js';

export const inventoryApi = {
  getIngredients: async () => {
    const res = await api.get('/inventory');
    return res.data.data;
  },
  getLowStockAlerts: async () => {
    const res = await api.get('/inventory/alerts');
    return res.data.data;
  },
  createIngredient: async (data) => {
    const res = await api.post('/inventory', data);
    return res.data.data;
  },
  restock: async (id, { quantity, unitCost, vendorId }) => {
    const res = await api.post(`/inventory/${id}/restock`, { quantity, unitCost, vendorId });
    return res.data.data;
  },
};
