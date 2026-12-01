import { Expense } from '../../models/Expense.model.js';
import { Vendor } from '../../models/Vendor.model.js';
import { Order } from '../../models/Order.model.js';
import { Ingredient } from '../../models/Ingredient.model.js';
import { Table } from '../../models/Table.model.js';
import { DeliveryDriver } from '../../models/DeliveryDriver.model.js';
import { ApiError } from '../../utils/api-error.js';
import { emitDriverLocation } from '../../sockets/socket.server.js';

export const CAFE_HUB = {
  name: 'Café Luxe Flagship',
  address: '142 Mercer St, SoHo',
  // [longitude, latitude]
  coordinates: [-73.9982, 40.7224],
};

const DEFAULT_VENDOR_GEO = [
  { address: '310 Hudson St, West Roastery', coordinates: [-74.0068, 40.7268] },
  { address: '88 Canal St, Cold Chain Hub', coordinates: [-73.9942, 40.7165] },
  { address: '205 Bleecker St, Artisan Bakery', coordinates: [-74.0019, 40.7294] },
];

function computeHaversineMeters([lng1, lat1], [lng2, lat2]) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function ensureGeoLogisticsReady() {
  const vendors = await Vendor.find().sort({ createdAt: 1 });
  for (let i = 0; i < vendors.length; i++) {
    const v = vendors[i];
    if (!v.location?.coordinates || v.location.coordinates.length !== 2) {
      const preset = DEFAULT_VENDOR_GEO[i % DEFAULT_VENDOR_GEO.length];
      v.address = v.address || preset.address;
      v.location = { type: 'Point', coordinates: preset.coordinates };
      await v.save();
    }
  }

  let driverCount = await DeliveryDriver.countDocuments();
  if (driverCount === 0) {
    const firstVendor = vendors[0];
    const startCoords = firstVendor?.location?.coordinates || [-74.0068, 40.7268];
    const midCoords = [
      Number(((startCoords[0] + CAFE_HUB.coordinates[0]) / 2 - 0.0008).toFixed(6)),
      Number(((startCoords[1] + CAFE_HUB.coordinates[1]) / 2 + 0.0005).toFixed(6)),
    ];
    const dist = computeHaversineMeters(midCoords, CAFE_HUB.coordinates);

    await DeliveryDriver.create({
      vehicleCode: 'M-02',
      riderName: 'Rider 01 (Tariq)',
      phone: '+1 555-0192',
      status: 'EN_ROUTE',
      location: { type: 'Point', coordinates: midCoords },
      destination: { type: 'Point', coordinates: CAFE_HUB.coordinates },
      activeVendorId: firstVendor?._id || null,
      speedKmh: 26,
      heading: 122,
      etaMinutes: Math.max(1, Math.round(dist / 350)),
      distanceToCafeMeters: dist,
      routeHistory: [startCoords, midCoords],
      lastGpsFix: new Date(),
    });
  }
}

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
  await ensureGeoLogisticsReady();
  return Vendor.find().sort({ balanceDue: -1 });
}

export async function createVendorItem(data) {
  const { lat, lng, address, ...rest } = data;
  const coordinates =
    Number.isFinite(lng) && Number.isFinite(lat) ? [lng, lat] : [-74.0045, 40.7252];
  return Vendor.create({
    ...rest,
    address: address || 'Local Supply Hub',
    location: { type: 'Point', coordinates },
  });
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

  await Expense.create({
    title: `Payment to ${vendor.name}`,
    category: 'VENDOR',
    amount,
    paymentMethod: method === 'CASH' ? 'CASH' : 'BANK_TRANSFER',
    vendorId: vendor._id,
  });

  return vendor;
}

/**
 * MongoDB $geoNear geospatial proximity lookup for vendors & live riders
 */
export async function findNearbyVendorsService(lng, lat, maxDistance = 25000) {
  await ensureGeoLogisticsReady();
  const targetLng = Number.isFinite(lng) ? lng : CAFE_HUB.coordinates[0];
  const targetLat = Number.isFinite(lat) ? lat : CAFE_HUB.coordinates[1];

  return Vendor.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [targetLng, targetLat] },
        distanceField: 'distanceMeters',
        maxDistance,
        spherical: true,
      },
    },
    { $sort: { distanceMeters: 1 } },
  ]);
}

export async function fetchLiveTrackingSnapshot() {
  await ensureGeoLogisticsReady();

  // MongoDB $geoNear aggregation from Cafe Hub to compute exact geodesic distances
  const [drivers, nearbyVendors] = await Promise.all([
    DeliveryDriver.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: CAFE_HUB.coordinates },
          distanceField: 'geoDistanceMeters',
          spherical: true,
        },
      },
      {
        $lookup: {
          from: 'vendors',
          localField: 'activeVendorId',
          foreignField: '_id',
          as: 'activeVendor',
        },
      },
      {
        $unwind: {
          path: '$activeVendor',
          preserveNullAndEmptyArrays: true,
        },
      },
    ]),
    Vendor.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: CAFE_HUB.coordinates },
          distanceField: 'distanceMeters',
          spherical: true,
        },
      },
      { $sort: { distanceMeters: 1 } },
    ]),
  ]);

  return {
    cafeHub: CAFE_HUB,
    drivers,
    vendors: nearbyVendors,
  };
}

export async function updateDriverLocationService(driverId, payload) {
  const driver = await DeliveryDriver.findById(driverId);
  if (!driver) {
    throw ApiError.notFound('Delivery driver not found');
  }

  const nextCoords = [payload.lng, payload.lat];
  const distanceMeters = computeHaversineMeters(nextCoords, CAFE_HUB.coordinates);
  const speed = payload.speedKmh ?? driver.speedKmh ?? 24;
  const etaMinutes =
    distanceMeters <= 40
      ? 0
      : Math.max(1, Math.round((distanceMeters / 1000 / Math.max(speed, 12)) * 60));

  driver.location = { type: 'Point', coordinates: nextCoords };
  driver.distanceToCafeMeters = distanceMeters;
  driver.etaMinutes = etaMinutes;
  driver.lastGpsFix = new Date();

  if (payload.status) driver.status = payload.status;
  else if (distanceMeters <= 40) driver.status = 'DELIVERED';
  else driver.status = 'EN_ROUTE';

  if (payload.speedKmh !== undefined) driver.speedKmh = payload.speedKmh;
  if (payload.heading !== undefined) driver.heading = payload.heading;
  if (payload.activeVendorId !== undefined) driver.activeVendorId = payload.activeVendorId || null;

  if (payload.resetTrail) {
    driver.routeHistory = [nextCoords];
  } else {
    const history = Array.isArray(driver.routeHistory) ? [...driver.routeHistory, nextCoords] : [nextCoords];
    driver.routeHistory = history.slice(-35);
  }

  await driver.save();

  const populated = await DeliveryDriver.findById(driver._id).populate('activeVendorId').lean();
  const broadcastPayload = {
    ...populated,
    activeVendor: populated?.activeVendorId || null,
    geoDistanceMeters: distanceMeters,
  };
  emitDriverLocation(broadcastPayload);

  return broadcastPayload;
}

export async function fetchMonthlyReport(year, month) {
  const now = new Date();
  const targetYear = year ? parseInt(year, 10) : now.getFullYear();
  const targetMonth = month ? parseInt(month, 10) - 1 : now.getMonth();

  const startOfMonth = new Date(targetYear, targetMonth, 1);
  const endOfMonth = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);
  const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();

  const [paidOrders, expenses, recentVendorRows] = await Promise.all([
    Order.find({
      paymentStatus: 'PAID',
      createdAt: { $gte: startOfMonth, $lte: endOfMonth },
    }).lean(),
    Expense.find({
      expenseDate: { $gte: startOfMonth, $lte: endOfMonth },
    })
      .populate('vendorId', 'name')
      .lean(),
    Vendor.find().select('name supplyType balanceDue totalPaid').sort({ balanceDue: -1 }).lean(),
  ]);

  const monthlyRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netMonthlyProfit = monthlyRevenue - totalExpenses;
  const averageOrderValue = paidOrders.length > 0 ? monthlyRevenue / paidOrders.length : 0;
  const profitMarginPercent =
    monthlyRevenue > 0 ? Number(((netMonthlyProfit / monthlyRevenue) * 100).toFixed(1)) : 0;

  // Expense breakdown by category
  const expenseBreakdown = { RENT: 0, UTILITIES: 0, VENDOR: 0, KITCHEN: 0, SALARY: 0 };
  for (const e of expenses) {
    if (expenseBreakdown[e.category] !== undefined) {
      expenseBreakdown[e.category] += e.amount;
    }
  }

  // Payment method distribution
  const paymentMethodBreakdown = { CASH: 0, CARD: 0, DIGITAL: 0 };
  for (const o of paidOrders) {
    if (paymentMethodBreakdown[o.paymentMethod] !== undefined) {
      paymentMethodBreakdown[o.paymentMethod] += o.totalAmount;
    }
  }

  // Daily financial trend across all days of the target month
  const dailyMap = new Map();
  for (let d = 1; d <= daysInMonth; d++) {
    dailyMap.set(d, {
      day: d,
      label: `${d}`,
      revenue: 0,
      expenses: 0,
      profit: 0,
      orders: 0,
    });
  }

  for (const o of paidOrders) {
    const day = new Date(o.createdAt).getDate();
    const bucket = dailyMap.get(day);
    if (bucket) {
      bucket.revenue += o.totalAmount;
      bucket.orders += 1;
    }
  }

  for (const e of expenses) {
    const day = new Date(e.expenseDate).getDate();
    const bucket = dailyMap.get(day);
    if (bucket) {
      bucket.expenses += e.amount;
    }
  }

  const dailyTrend = Array.from(dailyMap.values()).map((d) => ({
    ...d,
    revenue: Number(d.revenue.toFixed(2)),
    expenses: Number(d.expenses.toFixed(2)),
    profit: Number((d.revenue - d.expenses).toFixed(2)),
  }));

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
  const topItems = Array.from(itemMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  return {
    year: targetYear,
    month: targetMonth + 1,
    monthlyRevenue,
    totalExpenses,
    netMonthlyProfit,
    averageOrderValue,
    profitMarginPercent,
    expenseBreakdown,
    paymentMethodBreakdown,
    dailyTrend,
    topItems,
    ordersCount: paidOrders.length,
    vendorsSummary: recentVendorRows,
  };
}

export async function fetchDashboardAnalytics() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [todayOrders, todayExpenses, lowStockCount, activeOrders, allTables] = await Promise.all([
    Order.find({ paymentStatus: 'PAID', updatedAt: { $gte: startOfDay, $lte: endOfDay } }).lean(),
    Expense.find({ expenseDate: { $gte: startOfDay, $lte: endOfDay } }).lean(),
    Ingredient.countDocuments({ $expr: { $lte: ['$currentStock', '$reorderLevel'] } }),
    Order.find({ status: { $in: ['NEW', 'PREPARING', 'READY'] } }).select('status').lean(),
    Table.find().select('tableNumber status').lean(),
  ]);

  const todaySales = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const todayExpense = todayExpenses.reduce((sum, e) => sum + e.amount, 0);
  const todayProfit = todaySales - todayExpense;
  const averageTicket = todayOrders.length > 0 ? todaySales / todayOrders.length : 0;

  // Shift Activity breakdown
  const totalTablesCount = allTables.length;
  const openBillingTables = allTables
    .filter((t) => t.status === 'BILLING')
    .map((t) => t.tableNumber);
  const occupiedTablesCount = allTables.filter((t) => t.status !== 'FREE').length;
  const floorOccupancyPercent =
    totalTablesCount > 0 ? Math.round((occupiedTablesCount / totalTablesCount) * 100) : 0;

  const newOrdersCount = activeOrders.filter((o) => o.status === 'NEW').length;
  const preparingOrdersCount = activeOrders.filter((o) => o.status === 'PREPARING').length;
  const readyOrdersCount = activeOrders.filter((o) => o.status === 'READY').length;

  // Hourly sales & order count distribution for today (8am to 10pm)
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
    averageTicket,
    lowStockCount,
    totalActiveOrders: activeOrders.length,
    newOrdersCount,
    preparingOrdersCount,
    readyOrdersCount,
    openBillingTables,
    occupiedTablesCount,
    totalTablesCount,
    floorOccupancyPercent,
    ordersCount: todayOrders.length,
    hourlyData,
  };
}
