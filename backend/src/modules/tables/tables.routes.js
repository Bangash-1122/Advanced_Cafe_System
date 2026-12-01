import { Router } from 'express';
import { Table } from '../../models/Table.model.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { ApiError } from '../../utils/api-error.js';

const router = Router();

// GET /api/v1/tables (Public or protected for 3D floor map & waiter POS)
router.get('/', async (req, res, next) => {
  try {
    const tables = await Table.find().populate('activeOrderId').sort({ tableNumber: 1 });
    res.json({ success: true, data: tables });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/tables/:tableNumber
router.get('/:tableNumber', async (req, res, next) => {
  try {
    const param = req.params.tableNumber.toUpperCase();
    const table = await Table.findOne({
      $or: [{ tableNumber: param }, { qrSlug: param.toLowerCase() }],
    }).populate('activeOrderId');

    if (!table) {
      throw ApiError.notFound(`Table ${param} not found`);
    }

    res.json({ success: true, data: table });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/tables/:id/status
router.patch('/:id/status', requireAuth, requireRoles('WAITER', 'MANAGER', 'OWNER', 'CASHIER'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const table = await Table.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.json({ success: true, message: 'Table status updated', data: table });
  } catch (err) {
    next(err);
  }
});

export default router;
