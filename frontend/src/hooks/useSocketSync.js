import { useEffect } from 'react';
import { toast } from 'sonner';
import { getSocket, joinRoleRoom } from '../sockets/socket.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useAlertStore } from '../store/useAlertStore.js';
import { playReadyChime } from './useAudioChime.js';

export function useSocketSync() {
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
      toast.success(`Table ${data.tableNumber}: Order Ready!`, {
        description: 'Chef has plated the order for pickup.',
        duration: 8000,
      });
    };

    const handleOrderNew = (order) => {
      if (['KITCHEN', 'MANAGER', 'OWNER', 'WAITER'].includes(user?.role)) {
        toast.info(`New Order: Table ${order.tableNumber}`, {
          description: `#${order.orderNumber} placed via ${order.source}`,
        });
      }
    };

    const handleStockLow = (ingredient) => {
      if (['KITCHEN', 'MANAGER', 'OWNER'].includes(user?.role)) {
        toast.warning(`Low Stock: ${ingredient.name}`, {
          description: `Remaining: ${ingredient.currentStock} ${ingredient.unit}`,
        });
      }
    };

    socket.on('order:ready', handleOrderReady);
    socket.on('order:new', handleOrderNew);
    socket.on('stock:low', handleStockLow);

    return () => {
      socket.off('order:ready', handleOrderReady);
      socket.off('order:new', handleOrderNew);
      socket.off('stock:low', handleStockLow);
    };
  }, [user, pushReadyAlert, soundEnabled]);
}
