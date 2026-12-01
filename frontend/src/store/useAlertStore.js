import { create } from 'zustand';

export const useAlertStore = create((set) => ({
  readyAlerts: [],
  soundEnabled: true,

  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

  pushReadyAlert: (alert) =>
    set((state) => ({
      readyAlerts: [
        {
          id: alert.orderId || `${Date.now()}-${Math.random()}`,
          tableNumber: alert.tableNumber,
          items: alert.items || [],
          readyAt: alert.readyAt || new Date().toISOString(),
          timestamp: Date.now(),
        },
        ...state.readyAlerts.slice(0, 19), // keep max 20 alerts
      ],
    })),

  dismissAlert: (id) =>
    set((state) => ({
      readyAlerts: state.readyAlerts.filter((a) => a.id !== id),
    })),

  clearAllAlerts: () => set({ readyAlerts: [] }),
}));
