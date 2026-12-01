import { Router } from 'express';
import * as orderController from './order.controller.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { qrOrderLimiter } from '../../middleware/rate-limit.middleware.js';
import { createOrderSchema, updateOrderStatusSchema } from './order.validation.js';

const router = Router();

// POST /api/v1/orders/qr (Public QR order with rate limit & atomic stock deduction)
router.post('/qr', qrOrderLimiter, validate(createOrderSchema), orderController.createQrOrder);

// POST /api/v1/orders (Waiter/Manager POS order)
router.post('/', requireAuth, requireRoles('WAITER', 'MANAGER', 'OWNER', 'CASHIER'), validate(createOrderSchema), orderController.createWaiterOrder);

// PATCH /api/v1/orders/:id/status (Kitchen/Waiter updates status: PREPARING, READY, SERVED)
router.patch('/:id/status', requireAuth, requireRoles('KITCHEN', 'WAITER', 'MANAGER', 'OWNER'), validate(updateOrderStatusSchema), orderController.updateOrderStatus);

// GET /api/v1/orders/kds (Active kitchen tickets)
router.get('/kds', requireAuth, orderController.getKdsOrders);

// GET /api/v1/orders/track/:id (Public order tracker)
router.get('/track/:id', orderController.getOrderById);

// GET /api/v1/orders (All orders list)
router.get('/', requireAuth, orderController.getAllOrders);

export default router;
