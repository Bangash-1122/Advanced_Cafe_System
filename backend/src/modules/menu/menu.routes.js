import { Router } from 'express';
import * as menuController from './menu.controller.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { createMenuItemSchema, updateMenuItemSchema } from './menu.validation.js';

const router = Router();

// GET /api/v1/menu (Public for QR guests & POS cached 60s in Redis)
router.get('/', menuController.getMenu);

// Admin / Manager endpoints
router.post('/', requireAuth, requireRoles('OWNER', 'MANAGER'), validate(createMenuItemSchema), menuController.createMenuItem);
router.patch('/:id', requireAuth, requireRoles('OWNER', 'MANAGER'), validate(updateMenuItemSchema), menuController.updateMenuItem);

export default router;
