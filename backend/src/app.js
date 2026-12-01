import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { standardLimiter } from './middleware/rate-limit.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';

// Domain Route Imports
import authRoutes from './modules/auth/auth.routes.js';
import menuRoutes from './modules/menu/menu.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import ordersRoutes from './modules/orders/order.routes.js';
import billingRoutes from './modules/billing/billing.routes.js';
import financeRoutes from './modules/finance/finance.routes.js';
import staffRoutes from './modules/staff/staff.routes.js';
import tableRoutes from './modules/tables/tables.routes.js';
import rolesRoutes from './modules/roles/roles.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Standard API rate limiter
  app.use('/api', standardLimiter);

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      service: 'Advanced Café Management & Table QR Ordering API',
    });
  });

  // Mount API Domain Routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/menu', menuRoutes);
  app.use('/api/v1/inventory', inventoryRoutes);
  app.use('/api/v1/orders', ordersRoutes);
  app.use('/api/v1/billing', billingRoutes);
  app.use('/api/v1/finance', financeRoutes);
  app.use('/api/v1/staff', staffRoutes);
  app.use('/api/v1/tables', tableRoutes);
  app.use('/api/v1/roles', rolesRoutes);

  // Unified Error Handler
  app.use(errorHandler);

  return app;
}
