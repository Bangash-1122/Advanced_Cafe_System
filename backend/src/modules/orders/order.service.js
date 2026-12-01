import { Order } from '../../models/Order.model.js';
import { Table } from '../../models/Table.model.js';
import { MenuItem } from '../../models/MenuItem.model.js';
import { Ingredient } from '../../models/Ingredient.model.js';
import { ApiError } from '../../utils/api-error.js';
import { emitNewOrder, emitOrderStatusUpdate, emitStockLow } from '../../sockets/socket.server.js';
import { logger } from '../../utils/logger.js';

export async function createOrderService(orderData, source = 'QR') {
  const { tableNumber, items, notes } = orderData;
  const normalizedTable = tableNumber.toUpperCase();

  const table = await Table.findOne({ tableNumber: normalizedTable });
  if (!table) {
    throw ApiError.notFound(`Table ${normalizedTable} does not exist`);
  }

  // 1. Calculate required ingredients from MenuItem recipes
  const itemIds = items.map((i) => i.menuItemId);
  const menuItems = await MenuItem.find({ _id: { $in: itemIds } }).populate('recipe.ingredientId');
  const menuMap = new Map(menuItems.map((m) => [m._id.toString(), m]));

  const requiredIngredients = new Map();
  for (const item of items) {
    const menuItem = menuMap.get(item.menuItemId.toString());
    if (!menuItem) continue;

    for (const recipeItem of menuItem.recipe) {
      if (!recipeItem.ingredientId) continue;
      const ingId = recipeItem.ingredientId._id.toString();
      const needed = recipeItem.quantity * item.quantity;
      requiredIngredients.set(ingId, (requiredIngredients.get(ingId) || 0) + needed);
    }
  }

  // 2. Validate stock availability before deducting
  for (const [ingId, needed] of requiredIngredients.entries()) {
    const ing = await Ingredient.findById(ingId);
    if (!ing) continue;
    if (ing.currentStock < needed) {
      throw ApiError.badRequest(
        `Insufficient stock for ingredient: ${ing.name} (Available: ${ing.currentStock}${ing.unit}, Needed: ${needed}${ing.unit})`
      );
    }
  }

  // 3. Atomically deduct ingredient stock
  for (const [ingId, needed] of requiredIngredients.entries()) {
    const updatedIng = await Ingredient.findByIdAndUpdate(
      ingId,
      { $inc: { currentStock: -needed } },
      { new: true }
    );
    if (updatedIng && updatedIng.currentStock <= updatedIng.reorderLevel) {
      emitStockLow(updatedIng);
    }
  }

  // 4. Create Order
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;

  const order = await Order.create({
    orderNumber,
    tableNumber: normalizedTable,
    source,
    items,
    status: 'NEW',
    paymentStatus: 'PENDING',
    paymentMethod: 'UNPAID',
    totalAmount,
    notes: notes || '',
  });

  // 5. Update Table status to OCCUPIED
  table.status = 'OCCUPIED';
  table.activeOrderId = order._id;
  await table.save();

  // 6. Broadcast Real-Time Socket Event
  emitNewOrder(order);
  logger.info({ orderNumber, tableNumber: normalizedTable, totalAmount }, 'Order placed & ingredients deducted');

  return order;
}

export async function updateOrderStatusService(orderId, newStatus) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  order.status = newStatus;
  if (newStatus === 'READY') {
    order.readyAt = new Date();
  }
  await order.save();

  emitOrderStatusUpdate(order);
  return order;
}

export async function getKdsOrdersService() {
  return Order.find({ status: { $in: ['NEW', 'PREPARING'] } })
    .sort({ createdAt: 1 })
    .lean();
}

export async function getOrderByIdService(orderId) {
  const order = await Order.findById(orderId).lean();
  if (!order) {
    throw ApiError.notFound('Order not found');
  }
  return order;
}

export async function getAllOrdersService(filter = {}) {
  return Order.find(filter).sort({ createdAt: -1 }).lean();
}
