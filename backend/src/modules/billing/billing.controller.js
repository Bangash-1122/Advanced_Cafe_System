import * as billingService from './billing.service.js';

export async function getTableBilling(req, res, next) {
  try {
    const data = await billingService.fetchTableBilling(req.params.tableNumber);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function payOrder(req, res, next) {
  try {
    const { paymentMethod } = req.body;
    const settled = await billingService.settleOrderPayment(req.params.id, paymentMethod);
    res.json({
      success: true,
      message: 'Table bill settled successfully',
      data: settled,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTodayClosingPreview(req, res, next) {
  try {
    const summary = await billingService.calculateTodaySummary();
    res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
}

export async function submitDayClosing(req, res, next) {
  try {
    const { actualCashSubmitted } = req.body;
    const closing = await billingService.submitDayClosingService(Number(actualCashSubmitted) || 0, req.user?.id);
    res.status(201).json({
      success: true,
      message: 'Day closing recorded & cash reconciled',
      data: closing,
    });
  } catch (err) {
    next(err);
  }
}

export async function getDayClosings(req, res, next) {
  try {
    const history = await billingService.getDayClosingsHistory();
    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
}
