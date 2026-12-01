import { Router } from 'express';
import * as billingController from './billing.controller.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { payOrderSchema, dayClosingSchema } from './billing.validation.js';

const router = Router();

// GET /api/v1/billing/table/:tableNumber
router.get('/table/:tableNumber', requireAuth, billingController.getTableBilling);

// POST /api/v1/billing/orders/:id/pay (Cashier settles table bill via Cash, Card, or Digital/QR)
router.post('/orders/:id/pay', requireAuth, requireRoles('CASHIER', 'MANAGER', 'OWNER'), validate(payOrderSchema), billingController.payOrder);

// GET /api/v1/billing/day-closing/today
router.get('/day-closing/today', requireAuth, billingController.getTodayClosingPreview);

// POST /api/v1/billing/day-closing (Aggregates daily payment totals, expenses, net profit & cash discrepancy)
router.post('/day-closing', requireAuth, requireRoles('CASHIER', 'MANAGER', 'OWNER'), validate(dayClosingSchema), billingController.submitDayClosing);

// GET /api/v1/billing/day-closing/history
router.get('/day-closing/history', requireAuth, billingController.getDayClosings);

export default router;
