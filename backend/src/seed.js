import dotenv from 'dotenv';
dotenv.config();

import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.model.js';
import { Table } from './models/Table.model.js';
import { Ingredient } from './models/Ingredient.model.js';
import { MenuItem } from './models/MenuItem.model.js';
import { Vendor } from './models/Vendor.model.js';
import { Expense } from './models/Expense.model.js';
import { Staff } from './models/Staff.model.js';
import { Order } from './models/Order.model.js';
import { DeliveryDriver } from './models/DeliveryDriver.model.js';
import { logger } from './utils/logger.js';

export async function runSeed() {
  logger.info('Seeding Café database with SRS v1.0 specifications...');

  await Promise.all([
    User.deleteMany({}),
    Table.deleteMany({}),
    Ingredient.deleteMany({}),
    MenuItem.deleteMany({}),
    Vendor.deleteMany({}),
    Expense.deleteMany({}),
    Staff.deleteMany({}),
    Order.deleteMany({}),
    DeliveryDriver.deleteMany({}),
  ]);

  // 1. Staff Logins (Owner, Manager, Cashier, Waiter, Kitchen)
  const defaultPassword = await bcrypt.hash('password123', 10);
  const staffUsers = [
    { name: 'Elena Vance (Owner)', email: 'owner@cafe.com', role: 'OWNER' },
    { name: 'Marcus Sterling (Manager)', email: 'manager@cafe.com', role: 'MANAGER' },
    { name: 'Chloe Chen (Cashier)', email: 'cashier@cafe.com', role: 'CASHIER' },
    { name: 'Julian Woods (Waiter)', email: 'waiter@cafe.com', role: 'WAITER' },
    { name: 'Chef Gordon Ramirez', email: 'kitchen@cafe.com', role: 'KITCHEN' },
  ];

  const createdUsers = [];
  for (const s of staffUsers) {
    const user = await User.create({
      name: s.name,
      email: s.email,
      passwordHash: defaultPassword,
      role: s.role,
      isActive: true,
    });
    createdUsers.push(user);

    await Staff.create({
      fullName: s.name,
      role: s.role,
      phone: '+1 (555) 012-3456',
      shift: s.role === 'KITCHEN' ? 'Morning (08:00 - 16:00)' : 'Evening (16:00 - 00:00)',
      monthlySalary: s.role === 'OWNER' ? 6500 : s.role === 'MANAGER' ? 4500 : 3200,
      advancesTaken: s.role === 'WAITER' ? 200 : 0,
      salaryPaidThisMonth: false,
      attendance: [
        { date: new Date(Date.now() - 86400000), status: 'PRESENT', checkIn: '08:50', checkOut: '17:05' },
        { date: new Date(), status: 'PRESENT', checkIn: '08:55', checkOut: '17:00' },
      ],
    });
  }

  // 2. Vendors (with MongoDB 2dsphere GeoJSON coordinates)
  const vendors = await Vendor.create([
    {
      name: 'Artisan Roast Beanery',
      supplyType: 'Ethiopian & Colombian Coffee Beans',
      phone: '+1 555-8921',
      address: '310 Hudson St, West Roastery',
      location: { type: 'Point', coordinates: [-74.0068, 40.7268] },
      balanceDue: 850,
      totalPaid: 4200,
      ledger: [
        { amount: 1200, type: 'PURCHASE', method: 'BANK_TRANSFER', note: 'Weekly Specialty Roast Delivery', date: new Date(Date.now() - 3 * 86400000) },
        { amount: 350, type: 'PAYMENT', method: 'BANK_TRANSFER', note: 'Partial payment', date: new Date(Date.now() - 1 * 86400000) },
      ],
    },
    {
      name: 'Highland Organic Dairy Farm',
      supplyType: 'Whole Milk, Heavy Cream & Oat Milk',
      phone: '+1 555-4432',
      address: '88 Canal St, Cold Chain Hub',
      location: { type: 'Point', coordinates: [-73.9942, 40.7165] },
      balanceDue: 320,
      totalPaid: 2900,
      ledger: [
        { amount: 520, type: 'PURCHASE', method: 'BANK_TRANSFER', note: 'Weekly fresh dairy crates', date: new Date(Date.now() - 2 * 86400000) },
        { amount: 200, type: 'PAYMENT', method: 'CASH', note: 'Driver cash receipt', date: new Date(Date.now() - 1 * 86400000) },
      ],
    },
    {
      name: 'Golden Mill Artisan Bakery & Flour',
      supplyType: 'Croissant Dough, Brioche & Belgian Cocoa',
      phone: '+1 555-6671',
      address: '205 Bleecker St, Artisan Bakery',
      location: { type: 'Point', coordinates: [-74.0019, 40.7294] },
      balanceDue: 0,
      totalPaid: 1950,
      ledger: [
        { amount: 650, type: 'PURCHASE', method: 'BANK_TRANSFER', note: 'Pastry dough and sourdough supply', date: new Date(Date.now() - 4 * 86400000) },
        { amount: 650, type: 'PAYMENT', method: 'BANK_TRANSFER', note: 'Invoice cleared', date: new Date(Date.now() - 2 * 86400000) },
      ],
    },
  ]);

  // 2b. Live Delivery Driver (MongoDB 2dsphere GPS Tracking)
  await DeliveryDriver.create({
    vehicleCode: 'M-02',
    riderName: 'Rider 01 (Tariq)',
    phone: '+1 555-0192',
    status: 'EN_ROUTE',
    location: { type: 'Point', coordinates: [-74.0028, 40.7248] },
    destination: { type: 'Point', coordinates: [-73.9982, 40.7224] },
    activeVendorId: vendors[0]._id,
    speedKmh: 26,
    heading: 122,
    etaMinutes: 6,
    distanceToCafeMeters: 480,
    routeHistory: [
      [-74.0068, 40.7268],
      [-74.0049, 40.7259],
      [-74.0028, 40.7248],
    ],
    lastGpsFix: new Date(),
  });

  // 3. Raw Ingredients with Reorder Levels
  const ingredients = await Ingredient.create([
    { name: 'Specialty Espresso Roast Beans', category: 'Coffee', unit: 'g', currentStock: 5000, reorderLevel: 1000, unitCost: 0.04, vendorId: vendors[0]._id },
    { name: 'Organic Whole Milk', category: 'Dairy', unit: 'ml', currentStock: 22000, reorderLevel: 5000, unitCost: 0.003, vendorId: vendors[1]._id },
    { name: 'Barista Edition Oat Milk', category: 'Dairy Alternatives', unit: 'ml', currentStock: 9000, reorderLevel: 3000, unitCost: 0.005, vendorId: vendors[1]._id },
    { name: 'Pure Madagascar Vanilla Bean Syrup', category: 'Syrups', unit: 'ml', currentStock: 1800, reorderLevel: 400, unitCost: 0.02, vendorId: vendors[0]._id },
    { name: 'Roasted Pistachio Cream & Foam', category: 'Gourmet Toppings', unit: 'g', currentStock: 1100, reorderLevel: 300, unitCost: 0.07, vendorId: vendors[0]._id },
    { name: 'Belgian Molten Dark Chocolate', category: 'Pastry', unit: 'g', currentStock: 2500, reorderLevel: 600, unitCost: 0.03, vendorId: vendors[2]._id },
    { name: 'Kyoto Ceremonial Grade Matcha', category: 'Tea', unit: 'g', currentStock: 750, reorderLevel: 250, unitCost: 0.14, vendorId: vendors[0]._id },
    { name: '72-Layer French Butter Croissant', category: 'Bakery', unit: 'pcs', currentStock: 48, reorderLevel: 15, unitCost: 1.25, vendorId: vendors[2]._id },
    { name: 'Pasture Raised Eggs', category: 'Breakfast', unit: 'pcs', currentStock: 110, reorderLevel: 24, unitCost: 0.35, vendorId: vendors[1]._id },
    { name: 'Golden Brioche Slices', category: 'Bakery', unit: 'slices', currentStock: 45, reorderLevel: 14, unitCost: 0.45, vendorId: vendors[2]._id },
  ]);

  // 4. Menu Items with Linked Recipes (Automatic Ingredient Deduction)
  const menuItems = await MenuItem.create([
    {
      name: 'Double Ristretto Reserve',
      category: 'Coffee',
      price: 3.75,
      prepTimeMinutes: 4,
      isAvailable: true,
      isPopular: true,
      description: 'Intense 9-bar extraction with floral aroma and rich hazelnut crema.',
      imageUrl: 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=600&q=80',
      recipe: [{ ingredientId: ingredients[0]._id, quantity: 18 }],
    },
    {
      name: 'Spanish Caramel Iced Latte',
      category: 'Coffee',
      price: 5.95,
      prepTimeMinutes: 5,
      isAvailable: true,
      isPopular: true,
      description: 'Espresso poured over rich sweetened condensed milk, fresh whole milk, and crushed crystal ice.',
      imageUrl: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80',
      recipe: [
        { ingredientId: ingredients[0]._id, quantity: 18 },
        { ingredientId: ingredients[1]._id, quantity: 200 },
        { ingredientId: ingredients[3]._id, quantity: 25 },
      ],
    },
    {
      name: 'Signature Pistachio Cloud Latte',
      category: 'Coffee',
      price: 6.75,
      prepTimeMinutes: 7,
      isAvailable: true,
      isPopular: true,
      description: 'Velvety espresso with oat milk, crowned with silky whipped pistachio cream cold foam.',
      imageUrl: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=600&q=80',
      recipe: [
        { ingredientId: ingredients[0]._id, quantity: 18 },
        { ingredientId: ingredients[2]._id, quantity: 180 },
        { ingredientId: ingredients[4]._id, quantity: 35 },
      ],
    },
    {
      name: 'Silk Velvet Flat White',
      category: 'Coffee',
      price: 4.85,
      prepTimeMinutes: 5,
      isAvailable: true,
      isPopular: false,
      description: 'Pure double shot combined with silky micro-foam steamed milk in an 8oz cup.',
      imageUrl: 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?auto=format&fit=crop&w=600&q=80',
      recipe: [
        { ingredientId: ingredients[0]._id, quantity: 18 },
        { ingredientId: ingredients[1]._id, quantity: 160 },
      ],
    },
    {
      name: 'Ceremonial Uji Matcha Latte',
      category: 'Tea',
      price: 6.45,
      prepTimeMinutes: 6,
      isAvailable: true,
      isPopular: true,
      description: 'First-flush Japanese stone-ground matcha hand-whisked with creamy barista oat milk.',
      imageUrl: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=600&q=80',
      recipe: [
        { ingredientId: ingredients[6]._id, quantity: 5 },
        { ingredientId: ingredients[2]._id, quantity: 220 },
      ],
    },
    {
      name: '72-Layer Golden Butter Croissant',
      category: 'Artisan Bakery',
      price: 4.5,
      prepTimeMinutes: 3,
      isAvailable: true,
      isPopular: true,
      description: 'A.O.P. Normandy butter flaky laminated pastry baked fresh throughout the day.',
      imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80',
      recipe: [{ ingredientId: ingredients[7]._id, quantity: 1 }],
    },
    {
      name: 'Black Truffle Scrambled Brioche',
      category: 'Breakfast',
      price: 12.5,
      prepTimeMinutes: 11,
      isAvailable: true,
      isPopular: true,
      description: 'French soft-scrambled pasture eggs with black summer truffle butter on thick golden toasted brioche.',
      imageUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80',
      recipe: [
        { ingredientId: ingredients[8]._id, quantity: 3 },
        { ingredientId: ingredients[9]._id, quantity: 2 },
      ],
    },
    {
      name: 'Molten Belgian Chocolate Soufflé',
      category: 'Desserts',
      price: 8.25,
      prepTimeMinutes: 10,
      isAvailable: true,
      isPopular: false,
      description: 'Warm flowing dark chocolate center served with Madagascar vanilla sugar dust.',
      imageUrl: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80',
      recipe: [
        { ingredientId: ingredients[5]._id, quantity: 50 },
        { ingredientId: ingredients[8]._id, quantity: 1 },
      ],
    },
  ]);

  // 5. Tables T1 to T12 with 3D Floor Grid Coordinates
  const tables = [];
  const floorGrid = [
    { x: -5, y: 0, z: -4 },
    { x: -1.7, y: 0, z: -4 },
    { x: 1.7, y: 0, z: -4 },
    { x: 5, y: 0, z: -4 },
    { x: -5, y: 0, z: -0.5 },
    { x: -1.7, y: 0, z: -0.5 },
    { x: 1.7, y: 0, z: -0.5 },
    { x: 5, y: 0, z: -0.5 },
    { x: -5, y: 0, z: 3 },
    { x: -1.7, y: 0, z: 3 },
    { x: 1.7, y: 0, z: 3 },
    { x: 5, y: 0, z: 3 },
  ];

  for (let i = 1; i <= 12; i++) {
    const tableNumber = `T${i}`;
    tables.push({
      tableNumber,
      capacity: i % 4 === 0 ? 6 : i % 2 === 0 ? 2 : 4,
      qrSlug: `t${i}`,
      status: i === 3 ? 'OCCUPIED' : i === 7 ? 'BILLING' : 'FREE',
      coordinates: floorGrid[i - 1],
    });
  }
  await Table.create(tables);

  // 6. Realistic Initial Expenses for Financial Analytics
  const now = new Date();
  await Expense.create([
    {
      title: 'Commercial Downtown Café Lease',
      category: 'RENT',
      amount: 3400,
      paymentMethod: 'BANK_TRANSFER',
      expenseDate: new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 3)),
      recordedBy: createdUsers[0]._id,
    },
    {
      title: 'Electricity & HVAC Utilities Bill',
      category: 'UTILITIES',
      amount: 490,
      paymentMethod: 'BANK_TRANSFER',
      expenseDate: new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 2)),
      recordedBy: createdUsers[1]._id,
    },
    {
      title: 'Espresso Machine Group Head Gaskets & Maintenance',
      category: 'KITCHEN',
      amount: 185,
      paymentMethod: 'CASH',
      expenseDate: now,
      recordedBy: createdUsers[1]._id,
    },
    {
      title: 'Artisan Roast Restock Invoice #1042',
      category: 'VENDOR',
      amount: 350,
      paymentMethod: 'BANK_TRANSFER',
      vendorId: vendors[0]._id,
      expenseDate: new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 1)),
      recordedBy: createdUsers[1]._id,
    },
  ]);

  // 7. Seed Initial Orders (Today's Paid Orders, Historical Month Orders, & Active Kitchen/Waiter Tickets)
  const makeHourToday = (hr) => {
    const d = new Date();
    d.setHours(hr, 15, 0, 0);
    return d;
  };
  const sampleOrders = [
    {
      orderNumber: 'ORD-1035',
      tableNumber: 'T2',
      source: 'QR',
      items: [
        { menuItemId: menuItems[2]._id, name: menuItems[2].name, price: menuItems[2].price, quantity: 2 },
        { menuItemId: menuItems[5]._id, name: menuItems[5].name, price: menuItems[5].price, quantity: 2 },
      ],
      status: 'SERVED',
      paymentStatus: 'PAID',
      paymentMethod: 'CARD',
      totalAmount: Number((menuItems[2].price * 2 + menuItems[5].price * 2).toFixed(2)),
      createdAt: makeHourToday(9),
      updatedAt: makeHourToday(9),
    },
    {
      orderNumber: 'ORD-1038',
      tableNumber: 'T5',
      source: 'WAITER',
      items: [
        { menuItemId: menuItems[6]._id, name: menuItems[6].name, price: menuItems[6].price, quantity: 2 },
        { menuItemId: menuItems[3]._id, name: menuItems[3].name, price: menuItems[3].price, quantity: 2 },
      ],
      status: 'SERVED',
      paymentStatus: 'PAID',
      paymentMethod: 'DIGITAL',
      totalAmount: Number((menuItems[6].price * 2 + menuItems[3].price * 2).toFixed(2)),
      createdAt: makeHourToday(12),
      updatedAt: makeHourToday(12),
    },
    {
      orderNumber: 'ORD-1040',
      tableNumber: 'T1',
      source: 'QR',
      items: [
        { menuItemId: menuItems[1]._id, name: menuItems[1].name, price: menuItems[1].price, quantity: 3 },
        { menuItemId: menuItems[7]._id, name: menuItems[7].name, price: menuItems[7].price, quantity: 2 },
      ],
      status: 'SERVED',
      paymentStatus: 'PAID',
      paymentMethod: 'CASH',
      totalAmount: Number((menuItems[1].price * 3 + menuItems[7].price * 2).toFixed(2)),
      createdAt: makeHourToday(13),
      updatedAt: makeHourToday(13),
    },
    {
      orderNumber: 'ORD-1041',
      tableNumber: 'T7',
      source: 'WAITER',
      items: [
        { menuItemId: menuItems[6]._id, name: menuItems[6].name, price: menuItems[6].price, quantity: 2 },
        { menuItemId: menuItems[4]._id, name: menuItems[4].name, price: menuItems[4].price, quantity: 1 },
      ],
      status: 'SERVED',
      paymentStatus: 'PENDING',
      paymentMethod: 'UNPAID',
      totalAmount: Number((menuItems[6].price * 2 + menuItems[4].price).toFixed(2)),
      createdAt: makeHourToday(14),
      updatedAt: makeHourToday(14),
    },
    {
      orderNumber: 'ORD-1042',
      tableNumber: 'T3',
      source: 'QR',
      items: [
        { menuItemId: menuItems[3]._id, name: menuItems[3].name, price: menuItems[3].price, quantity: 2 },
        { menuItemId: menuItems[5]._id, name: menuItems[5].name, price: menuItems[5].price, quantity: 1 },
      ],
      status: 'READY',
      paymentStatus: 'PENDING',
      paymentMethod: 'UNPAID',
      totalAmount: Number((menuItems[3].price * 2 + menuItems[5].price).toFixed(2)),
      readyAt: new Date(Date.now() - 2 * 60000),
      notes: 'Extra hot oat foam',
    },
    {
      orderNumber: 'ORD-1043',
      tableNumber: 'T4',
      source: 'WAITER',
      items: [
        { menuItemId: menuItems[2]._id, name: menuItems[2].name, price: menuItems[2].price, quantity: 1 },
        { menuItemId: menuItems[0]._id, name: menuItems[0].name, price: menuItems[0].price, quantity: 2 },
      ],
      status: 'PREPARING',
      paymentStatus: 'PENDING',
      paymentMethod: 'UNPAID',
      totalAmount: Number((menuItems[2].price + menuItems[0].price * 2).toFixed(2)),
      notes: 'Serve espresso first',
    },
  ];
  await Order.create(sampleOrders);

  logger.info('Database seeded successfully with 12 Tables, 5 Staff Roles, Geo Drivers, Recipes, and Vendors!');
}

if (process.argv[1]?.endsWith('seed.js')) {
  try {
    await connectDB();
    await runSeed();
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    logger.error({ err: err.message }, 'Seed process terminated with error');
    process.exit(1);
  }
}
