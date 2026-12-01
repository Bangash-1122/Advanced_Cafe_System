import { Server } from 'socket.io';
import { logger } from '../utils/logger.js';

let ioInstance = null;

export function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    logger.info({ socketId: socket.id }, 'Real-time client socket connected');

    socket.on('join:kitchen', () => {
      socket.join('kitchen');
    });

    socket.on('join:waiter', () => {
      socket.join('waiters');
    });

    socket.on('join:management', () => {
      socket.join('management');
    });

    socket.on('join:table', (tableIdentifier) => {
      if (tableIdentifier) {
        const room = `table:${tableIdentifier.toString().toUpperCase()}`;
        socket.join(room);
        logger.info({ socketId: socket.id, room }, 'Joined table room');
      }
    });

    socket.on('disconnect', () => {
      logger.info({ socketId: socket.id }, 'Real-time client disconnected');
    });
  });

  ioInstance = io;
  return io;
}

export function getIO() {
  if (!ioInstance) {
    throw new Error('Socket.io server is not yet initialized');
  }
  return ioInstance;
}

// SRS Socket Event Emitters:
// order:new, order:ready, stock:low, order:status_updated, driver:location_update
export function emitNewOrder(order) {
  if (!ioInstance) return;
  ioInstance.to('kitchen').to('waiters').to('management').emit('order:new', order);
  const tableKey = order.tableNumber || order.tableCode;
  if (tableKey) {
    ioInstance.to(`table:${tableKey.toString().toUpperCase()}`).emit('order:status_updated', order);
  }
}

export function emitOrderStatusUpdate(order) {
  if (!ioInstance) return;
  ioInstance.to('kitchen').to('waiters').to('management').emit('order:status_updated', order);
  const tableKey = order.tableNumber || order.tableCode;
  if (tableKey) {
    ioInstance.to(`table:${tableKey.toString().toUpperCase()}`).emit('order:status_updated', order);
  }

  // When order is marked READY -> broadcast order:ready to waiters room
  if (order.status === 'READY') {
    ioInstance.to('waiters').to('management').emit('order:ready', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      items: order.items,
      readyAt: order.readyAt || new Date(),
    });
  }
}

export function emitStockLow(ingredient) {
  if (!ioInstance) return;
  ioInstance.to('kitchen').to('management').emit('stock:low', ingredient);
}

export function emitDriverLocation(driver) {
  if (!ioInstance) return;
  ioInstance.to('management').emit('driver:location_update', driver);
}
