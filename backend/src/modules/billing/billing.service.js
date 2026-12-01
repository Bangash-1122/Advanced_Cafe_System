import { Order } from '../../models/Order.model.js';
import { Table } from '../../models/Table.model.js';
import { Expense } from '../../models/Expense.model.js';
import { DayClosing } from '../../models/DayClosing.model.js';
import { ApiError } from '../../utils/api-error.js';

export async function fetchTableBilling(tableIdentifier) {
  const normalized = tableIdentifier.toUpperCase();
  const table = await Table.findOne({
    $or: [{ tableNumber: normalized }, { qrSlug: normalized.toLowerCase() }],
  });

  if (!table) {
    throw ApiError.notFound(`Table ${normalized} not found`);
  }

  const unpaidOrders = await Order.find({
    tableNumber: table.tableNumber,
    paymentStatus: 'PENDING',
  }).sort({ createdAt: -1 });

  const totalDue = unpaidOrders.reduce((sum, ord) => sum + ord.totalAmount, 0);

  return {
    table,
    orders: unpaidOrders,
    totalDue,
  };
}

export async function settleOrderPayment(orderId, paymentMethod) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  order.paymentStatus = 'PAID';
  order.paymentMethod = paymentMethod;
  if (order.status !== 'SERVED') {
    order.status = 'SERVED';
  }
  await order.save();

  // If no other unpaid orders remain for this table, free table
  const remainingUnpaid = await Order.countDocuments({
    tableNumber: order.tableNumber,
    paymentStatus: 'PENDING',
  });

  if (remainingUnpaid === 0) {
    await Table.findOneAndUpdate(
      { tableNumber: order.tableNumber },
      { status: 'FREE', activeOrderId: null }
    );
  }

  return order;
}

export async function calculateTodaySummary() {
  const today = new Date();
  const dateKey = today.toISOString().split('T')[0];

  const startOfDay = new Date(today.setHours(0, 0, 0, 0));
  const endOfDay = new Date(today.setHours(23, 59, 59, 999));

  const paidOrders = await Order.find({
    paymentStatus: 'PAID',
    updatedAt: { $gte: startOfDay, $lte: endOfDay },
  });

  let grossSales = 0;
  let cash = 0;
  let card = 0;
  let digital = 0;

  for (const ord of paidOrders) {
    grossSales += ord.totalAmount;
    if (ord.paymentMethod === 'CASH') cash += ord.totalAmount;
    else if (ord.paymentMethod === 'CARD') card += ord.totalAmount;
    else if (ord.paymentMethod === 'DIGITAL') digital += ord.totalAmount;
  }

  const expenses = await Expense.find({
    expenseDate: { $gte: startOfDay, $lte: endOfDay },
  });

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = grossSales - totalExpenses;

  return {
    dateKey,
    totalOrders: paidOrders.length,
    grossSales,
    paymentBreakdown: { cash, card, digital },
    totalExpenses,
    netProfit,
  };
}

export async function submitDayClosingService(actualCashSubmitted, userId) {
  const summary = await calculateTodaySummary();
  const cashDiscrepancy = actualCashSubmitted - summary.paymentBreakdown.cash;

  const existing = await DayClosing.findOne({ dateKey: summary.dateKey });
  if (existing) {
    existing.totalOrders = summary.totalOrders;
    existing.grossSales = summary.grossSales;
    existing.paymentBreakdown = summary.paymentBreakdown;
    existing.totalExpenses = summary.totalExpenses;
    existing.netProfit = summary.netProfit;
    existing.cashDiscrepancy = cashDiscrepancy;
    existing.closedBy = userId;
    await existing.save();
    return existing;
  }

  return DayClosing.create({
    dateKey: summary.dateKey,
    totalOrders: summary.totalOrders,
    grossSales: summary.grossSales,
    paymentBreakdown: summary.paymentBreakdown,
    totalExpenses: summary.totalExpenses,
    netProfit: summary.netProfit,
    cashDiscrepancy,
    closedBy: userId,
  });
}

export async function getDayClosingsHistory() {
  return DayClosing.find().populate('closedBy', 'name role').sort({ dateKey: -1 }).limit(30);
}
