import * as orderService from './order.service.js';

export async function createQrOrder(req, res, next) {
  try {
    const order = await orderService.createOrderService(req.body, 'QR');
    res.status(201).json({
      success: true,
      message: 'QR Table order created successfully',
      data: order,
    });
  } catch (err) {
    next(err);
  }
}

export async function createWaiterOrder(req, res, next) {
  try {
    const order = await orderService.createOrderService(req.body, 'WAITER');
    res.status(201).json({
      success: true,
      message: 'Waiter POS order placed successfully',
      data: order,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const { status } = req.body;
    const order = await orderService.updateOrderStatusService(req.params.id, status);
    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      data: order,
    });
  } catch (err) {
    next(err);
  }
}

export async function getKdsOrders(req, res, next) {
  try {
    const orders = await orderService.getKdsOrdersService();
    res.json({
      success: true,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
}

export async function getOrderById(req, res, next) {
  try {
    const order = await orderService.getOrderByIdService(req.params.id);
    res.json({
      success: true,
      data: order,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllOrders(req, res, next) {
  try {
    const { status, tableNumber } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (tableNumber) filter.tableNumber = tableNumber.toUpperCase();

    const orders = await orderService.getAllOrdersService(filter);
    res.json({
      success: true,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
}
