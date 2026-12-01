import { Expense } from '../../models/Expense.model.js';
import { Vendor } from '../../models/Vendor.model.js';
import { Order } from '../../models/Order.model.js';
import { Ingredient } from '../../models/Ingredient.model.js';
import { ApiError } from '../../utils/api-error.js';

export async function fetchExpenses(filter = {}) {
  return Expense.find(filter)
    .populate('vendorId', 'name')
    .populate('recordedBy', 'name')
    .sort({ expenseDate: -1 });
}

export async function recordExpense(data, userId) {
  const expense = await Expense.create({
    ...data,
    recordedBy: userId,
  });

  if (data.category === 'VENDOR' && data.vendorId) {
    const vendor = await Vendor.findById(data.vendorId);
    if (vendor) {
      vendor.balanceDue = Math.max(0, vendor.balanceDue - data.amount);
      vendor.totalPaid += data.amount;
      vendor.ledger.push({
        amount: data.amount,
        type: 'PAYMENT',
        method: data.paymentMethod || 'BANK_TRANSFER',
        note: data.title,
        date: new Date(),
      });
      await vendor.save();
    }
  }

  return expense;
}

export async function fetchVendors() {
  return Vendor.find().sort({ balanceDue: -1 });
}

export async function createVendorItem(data) {
  return Vendor.create(data);
}

export async function payVendorService(vendorId, { amount, method, note }) {
  const vendor = await Vendor.findById(vendorId);
  if (!vendor) {
    throw ApiError.notFound('Vendor not found');
  }

  vendor.balanceDue = Math.max(0, vendor.balanceDue - amount);
  vendor.totalPaid += amount;
  vendor.ledger.push({
    amount,
    type: 'PAYMENT',
    method: method || 'BANK_TRANSFER',
    note: note || 'Supplier payment',
    date: new Date(),
  });
  await vendor.save();

  // Log as expense
  await Expense.create({
    title: `Payment to ${vendor.name}`,
    category: 'VENDOR',
    amount,
    paymentMethod: method === 'CASH' ? 'CASH' : 'BANK_TRANSFER',
    vendorId: vendor._id,
  });

  return vendor;
}

export async function fetchMonthlyReport(year, month) {
  const now = new Date();
  const targetYear = year ? parseInt(year, 10) : now.getFullYear();
  const targetMonth = month ? parseInt(month, 10) - 1 : now.getMonth();

  const startOfMonth = new Date(targetYear, targetMonth, 1);
  const endOfMonth = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

  const paidOrders = await Order.find({
    paymentStatus: 'PAID',
    createdAt: { $gte: startOfMonth, $lte: endOfMonth },
  }).lean();

  const monthlyRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const expenses = await Expense.find({
    expenseDate: { $gte: startOfMonth, $lte: endOfMonth },
  }).lean();

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netMonthlyProfit = monthlyRevenue - totalExpenses;

  // Expense breakdown percentages
  const expenseBreakdown = { RENT: 0, UTILITIES: 0, VENDOR: 0, KITCHEN: 0, SALARY: 0 };
  for (const e of expenses) {
    if (expenseBreakdown[e.category] !== undefined) {
      expenseBreakdown[e.category] += e.amount;
    }
  }

  // Top selling items
  const itemMap = new Map();
  for (const ord of paidOrders) {
    for (const item of ord.items) {
      const prev = itemMap.get(item.name) || { name: item.name, quantity: 0, revenue: 0 };
      prev.quantity += item.quantity;
      prev.revenue += item.price * item.quantity;
      itemMap.set(item.name, prev);
    }
  }
  const topItems = Array.from(itemMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

  return {
    year: targetYear,
    month: targetMonth + 1,
    monthlyRevenue,
    totalExpenses,
    netMonthlyProfit,
    expenseBreakdown,
    topItems,
    ordersCount: paidOrders.length,
  };
}

export async function fetchDashboardAnalytics() {
  const today = new Date();
  const startOfDay = new Date(today.setHours(0, 0, 0, 0));
  const endOfDay = new Date(today.setHours(23, 59, 59, 999));

  const [todayOrders, todayExpenses, lowStockCount, totalActiveOrders] = await Promise.all([
    Order.find({ paymentStatus: 'PAID', updatedAt: { $gte: startOfDay, $lte: endOfDay } }).lean(),
    Expense.find({ expenseDate: { $gte: startOfDay, $lte: endOfDay } }).lean(),
    Ingredient.countDocuments({ $expr: { $lte: ['$currentStock', '$reorderLevel'] } }),
    Order.countDocuments({ status: { $in: ['NEW', 'PREPARING', 'READY'] } }),
  ]);

  const todaySales = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const todayExpense = todayExpenses.reduce((sum, e) => sum + e.amount, 0);
  const todayProfit = todaySales - todayExpense;

  // Hourly sales distribution for today (8am to 10pm)
  const hourlyData = [];
  for (let h = 8; h <= 22; h++) {
    hourlyData.push({ hour: `${h}:00`, sales: 0, orders: 0 });
  }

  for (const ord of todayOrders) {
    const hr = new Date(ord.createdAt).getHours();
    const entry = hourlyData.find((d) => d.hour === `${hr}:00`);
    if (entry) {
      entry.sales += ord.totalAmount;
      entry.orders += 1;
    }
  }

  return {
    todaySales,
    todayExpense,
    todayProfit,
    lowStockCount,
    totalActiveOrders,
    ordersCount: todayOrders.length,
    hourlyData,
  };
}
