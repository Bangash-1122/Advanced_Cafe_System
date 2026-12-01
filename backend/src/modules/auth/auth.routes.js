import { Router } from 'express';
import * as authController from './auth.controller.js';
import { validate } from '../../middleware/validate.middleware.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { authLimiter } from '../../middleware/rate-limit.middleware.js';
import { loginSchema, createUserSchema, updateUserSchema } from './auth.validation.js';

const router = Router();

// Authentication Endpoints
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.getMe);

// Complete User Management CRUD
router.post('/users', requireAuth, requireRoles('OWNER', 'MANAGER'), validate(createUserSchema), authController.createUser);
router.get('/users', requireAuth, requireRoles('OWNER', 'MANAGER'), authController.getUsers);
router.get('/users/:id', requireAuth, requireRoles('OWNER', 'MANAGER'), authController.getUser);
router.put('/users/:id', requireAuth, requireRoles('OWNER', 'MANAGER'), validate(updateUserSchema), authController.updateUser);
router.delete('/users/:id', requireAuth, requireRoles('OWNER'), authController.deleteUser);

export default router;
