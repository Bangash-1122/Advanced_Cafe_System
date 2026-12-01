import { Router } from 'express';
import * as rolesController from './roles.controller.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  updateRolePermissionsSchema,
  changeUserRoleSchema,
  createStaffUserSchema,
} from './roles.validation.js';

const router = Router();

// Strict Owner-Only Access for Role Permissions & System Staff Administration
router.use(requireAuth);
router.use(requireRoles('OWNER'));

// Role permissions matrix
router.get('/matrix', rolesController.getMatrix);
router.put('/matrix', validate(updateRolePermissionsSchema), rolesController.updateMatrix);

// Staff role management
router.get('/staff', rolesController.getStaffList);
router.post('/staff', validate(createStaffUserSchema), rolesController.createStaff);
router.patch('/staff/:id/role', validate(changeUserRoleSchema), rolesController.changeRole);
router.patch('/staff/:id/status', rolesController.toggleStatus);

export default router;
