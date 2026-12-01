import { Router } from 'express';
import * as inventoryController from './inventory.controller.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { createIngredientSchema, restockIngredientSchema } from './inventory.validation.js';

const router = Router();

// GET /api/v1/inventory
router.get('/', requireAuth, inventoryController.getIngredients);

// GET /api/v1/inventory/alerts
router.get('/alerts', requireAuth, inventoryController.getLowStockAlerts);

// POST /api/v1/inventory
router.post('/', requireAuth, requireRoles('OWNER', 'MANAGER'), validate(createIngredientSchema), inventoryController.createIngredient);

// POST /api/v1/inventory/:id/restock
router.post('/:id/restock', requireAuth, requireRoles('OWNER', 'MANAGER', 'KITCHEN'), validate(restockIngredientSchema), inventoryController.restockIngredient);

export default router;
