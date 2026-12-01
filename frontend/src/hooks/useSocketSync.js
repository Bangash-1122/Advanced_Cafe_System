import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getSocket, joinRoleRoom } from '../sockets/socket.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useAlertStore } from '../store/useAlertStore.js';
import { playReadyChime } from './useAudioChime.js';

export function useSocketSync() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { pushReadyAlert, soundEnabled } = useAlertStore();

  useEffect(() => {
    const socket = getSocket();

    if (user?.role) {
      joinRoleRoom(user.role);
    }

    const handleOrderReady = (data) => {
      pushReadyAlert(data);
      if (soundEnabled) {
        playReadyChime();
      }
      queryClient.invalidateQueries({ queryKey: ['readyOrders'] });
      queryClient.invalidateQueries({ queryKey: ['kdsTickets'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      toast.success(`Table ${data.tableNumber}: Order Ready!`, {
        description: 'Chef has plated the order for pickup.',
        duration: 8000,
      });
    };

    const handleOrderNew = (order) => {
      queryClient.invalidateQueries({ queryKey: ['kdsTickets'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardAnalytics'] });
      if (['KITCHEN', 'MANAGER', 'OWNER', 'WAITER'].includes(user?.role)) {
        toast.info(`New Order: Table ${order.tableNumber}`, {
          description: `#${order.orderNumber} placed via ${order.source}`,
        });
      }
    };

    const handleStatusUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['kdsTickets'] });
      queryClient.invalidateQueries({ queryKey: ['readyOrders'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardAnalytics'] });
    };

    const handleStockLow = (ingredient) => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardAnalytics'] });
      if (['KITCHEN', 'MANAGER', 'OWNER'].includes(user?.role)) {
        toast.warning(`Low Stock: ${ingredient.name}`, {
          description: `Remaining: ${ingredient.currentStock} ${ingredient.unit}`,
        });
      }
    };

    const handleDriverLocation = (updatedDriver) => {
      queryClient.setQueryData(['liveTracking'], (prev) => {
        if (!prev) return prev;
        const nextDrivers = (prev.drivers || []).map((d) =>
          d._id === updatedDriver._id ? { ...d, ...updatedDriver } : d
        );
        return { ...prev, drivers: nextDrivers };
      });
    };

    socket.on('order:ready', handleOrderReady);
    socket.on('order:new', handleOrderNew);
    socket.on('order:status_updated', handleStatusUpdated);
    socket.on('stock:low', handleStockLow);
    socket.on('driver:location_update', handleDriverLocation);

    return () => {
      socket.off('order:ready', handleOrderReady);
      socket.off('order:new', handleOrderNew);
      socket.off('order:status_updated', handleStatusUpdated);
      socket.off('stock:low', handleStockLow);
      socket.off('driver:location_update', handleDriverLocation);
    };
  }, [user, pushReadyAlert, soundEnabled, queryClient]);
}
