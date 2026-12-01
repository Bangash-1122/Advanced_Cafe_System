import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export function joinRoleRoom(role) {
  const s = getSocket();
  const normalized = (role || '').toUpperCase();
  if (normalized === 'KITCHEN') s.emit('join:kitchen');
  if (normalized === 'WAITER') s.emit('join:waiter');
  if (['OWNER', 'MANAGER', 'CASHIER'].includes(normalized)) s.emit('join:management');
}

export function joinTableRoom(tableCode) {
  const s = getSocket();
  if (tableCode) {
    s.emit('join:table', tableCode.toUpperCase());
  }
}
