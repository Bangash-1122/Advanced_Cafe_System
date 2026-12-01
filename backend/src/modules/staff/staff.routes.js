import { Router } from 'express';
import { Staff } from '../../models/Staff.model.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { ApiError } from '../../utils/api-error.js';

const router = Router();

// GET /api/v1/staff
router.get('/', requireAuth, requireRoles('MANAGER', 'OWNER'), async (req, res, next) => {
  try {
    const list = await Staff.find().sort({ fullName: 1 });
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/staff/:id/attendance
router.post('/:id/attendance', requireAuth, requireRoles('MANAGER', 'OWNER'), async (req, res, next) => {
  try {
    const { status, checkIn, checkOut, date } = req.body;
    const staff = await Staff.findById(req.params.id);
    if (!staff) throw ApiError.notFound('Staff record not found');

    staff.attendance.push({
      date: date ? new Date(date) : new Date(),
      status: status || 'PRESENT',
      checkIn: checkIn || '09:00',
      checkOut: checkOut || '17:00',
    });
    await staff.save();

    res.json({ success: true, message: 'Attendance marked', data: staff });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/staff/:id/advance
router.post('/:id/advance', requireAuth, requireRoles('MANAGER', 'OWNER'), async (req, res, next) => {
  try {
    const { amount } = req.body;
    const staff = await Staff.findById(req.params.id);
    if (!staff) throw ApiError.notFound('Staff record not found');

    staff.advancesTaken = (staff.advancesTaken || 0) + Number(amount);
    await staff.save();

    res.json({ success: true, message: 'Salary advance recorded', data: staff });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/staff/:id/payroll
router.patch('/:id/payroll', requireAuth, requireRoles('MANAGER', 'OWNER'), async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) throw ApiError.notFound('Staff record not found');

    staff.salaryPaidThisMonth = true;
    staff.advancesTaken = 0; // Settled
    await staff.save();

    res.json({ success: true, message: 'Monthly net salary marked as paid', data: staff });
  } catch (err) {
    next(err);
  }
});

export default router;
