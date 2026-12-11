const Order = require('../models/Order');
const { emitToRestaurant } = require('../services/realtimeService');

const VALID_STATUSES = ['Pending', 'Accepted', 'Preparing', 'Ready', 'Served', 'Completed', 'Cancelled'];

async function listOrders(req, res, next) {
  try {
    const { status, tableNumber, search, limit = 50 } = req.query;
    const query = { restaurantId: req.restaurantId };

    if (status && VALID_STATUSES.includes(status)) {
      query.status = status;
    }
    if (tableNumber) {
      query.tableNumber = String(tableNumber);
    }
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ orderNumber: regex }, { customerName: regex }, { customerPhone: regex }];
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(100, Number(limit) || 50))
      .lean();

    const statusCountsAgg = await Order.aggregate([
      { $match: { restaurantId: req.restaurantId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const statusCounts = Object.fromEntries(statusCountsAgg.map((s) => [s._id, s.count]));

    return res.json({
      success: true,
      data: {
        orders,
        statusCounts,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, note } = req.body;

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid order status' });
    }

    const order = await Order.findOne({ _id: id, restaurantId: req.restaurantId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.status = status;
    order.statusHistory.push({
      status,
      changedAt: new Date(),
      note: note ? String(note).trim() : `Status changed to ${status}`,
    });

    await order.save();

    emitToRestaurant(req.restaurantId, 'order:updated', order);

    return res.json({
      success: true,
      message: `Order updated to ${status}`,
      data: order,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listOrders,
  updateOrderStatus,
};
