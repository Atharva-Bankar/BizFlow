const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Invoice = require('../models/Invoice');
const { fail, fields } = require('../utils/access');
const { logAudit } = require('../utils/auditLogger');

function normalizeOrderItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    fail(400, 'Order must contain at least one item');
  }
  const items = rawItems.map((item) => {
    const name = typeof item?.name === 'string' ? item.name.trim() : '';
    const quantity = Number(item?.quantity);
    const price = Number(item?.price);
    if (!name) fail(400, 'Each order item must have a name');
    if (!Number.isInteger(quantity) || quantity < 1) fail(400, 'Item quantity must be a positive integer');
    if (!Number.isFinite(price) || price < 0) fail(400, 'Item price must be a non-negative number');
    return { name, quantity, price: Math.round(price * 100) / 100 };
  });
  const totalCents = items.reduce((sum, item) => sum + item.quantity * Math.round(item.price * 100), 0);
  return { items, totalAmount: totalCents / 100 };
}

// @desc    Get all orders
// @route   GET /api/orders
// @access  Admin, Staff
const getOrders = async (req, res, next) => {
  try {
    const { status, paymentStatus, page = 1, limit = 10 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (paymentStatus) query.paymentStatus = paymentStatus;

    const skip = (page - 1) * limit;
    const [orders, total] = await Promise.all([
      Order.find(query).populate('customer', 'name email').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Order.countDocuments(query)
    ]);

    res.json({ success: true, orders, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) || 1 } });
  } catch (error) {
    next(error);
  }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Admin, Staff
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('customer', 'name email phone');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// @desc    Create order with backend-enforced total calculation
// @route   POST /api/orders
// @access  Admin, Staff
const createOrder = async (req, res, next) => {
  try {
    const input = fields(req.body, ['customer', 'items', 'status', 'paymentStatus', 'notes']);
    const customer = await Customer.findOne({ _id: input.customer, isDeleted: false, status: 'active' });
    if (!customer) fail(400, 'Choose an active customer');

    const { items, totalAmount } = normalizeOrderItems(input.items);
    const order = await Order.create({
      customer: customer._id,
      items,
      totalAmount,
      ...(input.status !== undefined && { status: input.status }),
      ...(input.paymentStatus !== undefined && { paymentStatus: input.paymentStatus }),
      ...(input.notes !== undefined && { notes: input.notes }),
    });

    await logAudit({
      user: req.user,
      action: 'CREATE',
      module: 'order',
      recordId: order._id,
      description: `Created order ${order.orderNumber} for ${customer.name} (₹${totalAmount})`,
    });

    const populated = await Order.findById(order._id).populate('customer', 'name email');
    res.status(201).json({ success: true, message: 'Order created', order: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order
// @route   PUT /api/orders/:id
// @access  Admin, Staff
const updateOrder = async (req, res, next) => {
  try {
    const existing = await Order.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Order not found' });
    if (req.body.customer && !existing.customer.equals(req.body.customer)) {
      fail(400, 'Order customer cannot change');
    }

    const update = fields(req.body, ['items', 'status', 'paymentStatus', 'notes']);
    if (update.items !== undefined) {
      const { items, totalAmount } = normalizeOrderItems(update.items);
      update.items = items;
      update.totalAmount = totalAmount;
    }

    const order = await Order.findByIdAndUpdate(existing._id, update, { new: true, runValidators: true })
      .populate('customer', 'name email');

    await logAudit({
      user: req.user,
      action: 'UPDATE',
      module: 'order',
      recordId: order._id,
      description: `Updated order ${order.orderNumber}`,
    });

    res.json({ success: true, message: 'Order updated', order });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete order
// @route   DELETE /api/orders/:id
// @access  Admin
const deleteOrder = async (req, res, next) => {
  try {
    const existing = await Order.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Order not found' });

    const linkedInvoice = await Invoice.exists({ order: existing._id });
    if (linkedInvoice) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete an order linked to an invoice',
      });
    }

    const order = await Order.findByIdAndDelete(existing._id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    await logAudit({
      user: req.user,
      action: 'DELETE',
      module: 'order',
      recordId: order._id,
      description: `Deleted order ${order.orderNumber}`,
    });

    res.json({ success: true, message: 'Order deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getOrders, getOrderById, createOrder, updateOrder, deleteOrder };
