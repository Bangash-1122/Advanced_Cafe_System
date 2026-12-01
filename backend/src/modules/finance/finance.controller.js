import * as financeService from './finance.service.js';

export async function getExpenses(req, res, next) {
  try {
    const { category } = req.query;
    const filter = category && category !== 'ALL' ? { category } : {};
    const items = await financeService.fetchExpenses(filter);
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
}

export async function createExpense(req, res, next) {
  try {
    const expense = await financeService.recordExpense(req.body, req.user?.id);
    res.status(201).json({ success: true, message: 'Expense logged', data: expense });
  } catch (err) {
    next(err);
  }
}

export async function getVendors(req, res, next) {
  try {
    const vendors = await financeService.fetchVendors();
    res.json({ success: true, data: vendors });
  } catch (err) {
    next(err);
  }
}

export async function createVendor(req, res, next) {
  try {
    const vendor = await financeService.createVendorItem(req.body);
    res.status(201).json({ success: true, message: 'Vendor created', data: vendor });
  } catch (err) {
    next(err);
  }
}

export async function payVendor(req, res, next) {
  try {
    const updated = await financeService.payVendorService(req.params.id, req.body);
    res.json({ success: true, message: 'Payment to vendor recorded', data: updated });
  } catch (err) {
    next(err);
  }
}

export async function getNearbyVendors(req, res, next) {
  try {
    const lng = req.query.lng ? parseFloat(req.query.lng) : undefined;
    const lat = req.query.lat ? parseFloat(req.query.lat) : undefined;
    const maxDistance = req.query.maxDistance ? parseInt(req.query.maxDistance, 10) : 25000;
    const vendors = await financeService.findNearbyVendorsService(lng, lat, maxDistance);
    res.json({ success: true, data: vendors });
  } catch (err) {
    next(err);
  }
}

export async function getLiveTracking(req, res, next) {
  try {
    const snapshot = await financeService.fetchLiveTrackingSnapshot();
    res.json({ success: true, data: snapshot });
  } catch (err) {
    next(err);
  }
}

export async function updateDriverLocation(req, res, next) {
  try {
    const driver = await financeService.updateDriverLocationService(req.params.id, req.body);
    res.json({ success: true, message: 'Driver GPS location updated', data: driver });
  } catch (err) {
    next(err);
  }
}

export async function getMonthlyReports(req, res, next) {
  try {
    const { year, month } = req.query;
    const report = await financeService.fetchMonthlyReport(year, month);
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardAnalytics(req, res, next) {
  try {
    const analytics = await financeService.fetchDashboardAnalytics();
    res.json({ success: true, data: analytics });
  } catch (err) {
    next(err);
  }
}
