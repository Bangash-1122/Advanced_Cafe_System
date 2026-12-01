import { Router } from 'express';
import * as financeController from './finance.controller.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createExpenseSchema,
  createVendorSchema,
  payVendorSchema,
  updateDriverLocationSchema,
} from './finance.validation.js';

const router = Router();

// GET & POST /api/v1/finance/expenses
router.get('/expenses', requireAuth, financeController.getExpenses);
router.post('/expenses', requireAuth, requireRoles('CASHIER', 'MANAGER', 'OWNER'), validate(createExpenseSchema), financeController.createExpense);

// GET & POST /api/v1/finance/vendors
router.get('/vendors', requireAuth, financeController.getVendors);
router.get('/vendors/nearby', requireAuth, financeController.getNearbyVendors);
router.post('/vendors', requireAuth, requireRoles('MANAGER', 'OWNER'), validate(createVendorSchema), financeController.createVendor);

// POST /api/v1/finance/vendors/:id/pay
router.post('/vendors/:id/pay', requireAuth, requireRoles('MANAGER', 'OWNER'), validate(payVendorSchema), financeController.payVendor);

// Live Driver GPS & Geospatial Tracking (MongoDB 2dsphere)
router.get('/tracking/live', requireAuth, requireRoles('MANAGER', 'OWNER'), financeController.getLiveTracking);
router.patch('/drivers/:id/location', requireAuth, requireRoles('MANAGER', 'OWNER'), validate(updateDriverLocationSchema), financeController.updateDriverLocation);

// GET /api/v1/finance/reports/monthly
router.get('/reports/monthly', requireAuth, requireRoles('MANAGER', 'OWNER'), financeController.getMonthlyReports);

// GET /api/v1/finance/analytics/dashboard
router.get('/analytics/dashboard', requireAuth, requireRoles('MANAGER', 'OWNER'), financeController.getDashboardAnalytics);

export default router;
