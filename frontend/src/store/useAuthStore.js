import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  user: JSON.parse(localStorage.getItem('cafe_user') || 'null'),
  token: localStorage.getItem('cafe_token') || null,

  setAuth: (user, token) => {
    localStorage.setItem('cafe_user', JSON.stringify(user));
    localStorage.setItem('cafe_token', token);
    set({ user, token });
  },

  clearAuth: () => {
    localStorage.removeItem('cafe_user');
    localStorage.removeItem('cafe_token');
    set({ user: null, token: null });
  },

  hasRole: (roles) => {
    const current = useAuthStore.getState().user;
    if (!current) return false;
    if (current.role === 'OWNER') return true;
    return roles.includes(current.role);
  },
}));
