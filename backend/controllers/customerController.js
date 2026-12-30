const {fields, escapeRegex}=require('../utils/access');
const customerData = input => fields(input,['name','email','phone','address','city','state','dateOfBirth','status','notes']);
const Customer = require('../models/Customer');
const Booking = require('../models/Booking');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const { logAudit } = require('../utils/auditLogger');

// @desc    Get all customers (excluding soft-deleted)
// @route   GET /api/customers
// @access  Admin, Staff
const getCustomers = async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const query = { isDeleted: false };

    if (search) {
      const pattern = escapeRegex(search);
      query.$or = [
        { name: { $regex: pattern, $options: 'i' } },
        { email: { $regex: pattern, $options: 'i' } },
        { phone: { $regex: pattern, $options: 'i' } },
      ];
    }
    if (status) query.status = status;

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [customers, total] = await Promise.all([
      Customer.find(query).sort(sort).skip(skip).limit(Number(limit)),
      Customer.countDocuments(query)
    ]);

    res.json({
      success: true,
      customers,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get customer by ID with Customer 360 & Timeline
// @route   GET /api/customers/:id
// @access  Admin, Staff
const getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findOne({ _id: req.params.id, isDeleted: false });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    const [bookings, orders, invoices, payments] = await Promise.all([
      Booking.find({ customer: customer._id, isDeleted: false })
        .populate('service', 'name category price')
        .populate('employee', 'name position')
        .sort({ date: -1 }),
      Order.find({ customer: customer._id }).sort({ createdAt: -1 }),
      Invoice.find({ customer: customer._id, isDeleted: false }).sort({ invoiceDate: -1 }),
      Payment.find({ customer: customer._id }).populate('invoice', 'invoiceNumber total').sort({ paymentDate: -1 }),
    ]);

    // Aggregate Customer 360 metrics
    const paidPayments = payments.filter(p => p.status === 'paid');
    const totalSpending = paidPayments.reduce((sum, p) => sum + p.amount, 0);
    const completedBookings = bookings.filter(b => b.status === 'completed').length;
    const cancelledBookings = bookings.filter(b => b.status === 'cancelled').length;
    const outstanding = invoices
      .filter(i => i.paymentStatus === 'pending' || i.paymentStatus === 'overdue')
      .reduce((sum, i) => sum + Math.max(0, (i.total || 0) - (i.paidAmount || 0)), 0);

    const averageTransactionValue = paidPayments.length > 0 ? Math.round(totalSpending / paidPayments.length) : 0;
    const lastBooking = bookings[0] || null;

    // Build unified chronological activity timeline
    const timeline = [];

    // 1. Account Created
    timeline.push({
      id: `created-${customer._id}`,
      type: 'customer_created',
      title: 'Customer account created',
      description: `Registered with email ${customer.email}`,
      date: customer.createdAt,
      badge: 'info'
    });

    // 2. Bookings
    bookings.forEach(b => {
      timeline.push({
        id: `booking-${b._id}`,
        type: 'booking',
        title: `Booking: ${b.service?.name || 'Service'}`,
        description: `Status: ${b.status} • ₹${b.price} with ${b.employee?.name || 'Unassigned'}`,
        date: b.date || b.createdAt,
        badge: b.status === 'completed' ? 'success' : b.status === 'cancelled' ? 'danger' : 'warning'
      });
    });

    // 3. Invoices
    invoices.forEach(inv => {
      timeline.push({
        id: `invoice-${inv._id}`,
        type: 'invoice',
        title: `Invoice Generated: ${inv.invoiceNumber}`,
        description: `Total ₹${inv.total} • Status: ${inv.paymentStatus}`,
        date: inv.invoiceDate || inv.createdAt,
        badge: inv.paymentStatus === 'paid' ? 'success' : inv.paymentStatus === 'overdue' ? 'danger' : 'warning'
      });
    });

    // 4. Payments
    payments.forEach(p => {
      timeline.push({
        id: `payment-${p._id}`,
        type: 'payment',
        title: `Payment Received: ₹${p.amount.toLocaleString('en-IN')}`,
        description: `Via ${p.paymentMethod?.toUpperCase()} for ${p.invoice?.invoiceNumber || 'Invoice'}`,
        date: p.paymentDate || p.createdAt,
        badge: 'success'
      });
    });

    // Sort timeline by date descending
    timeline.sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json({
      success: true,
      customer,
      bookings,
      orders,
      invoices,
      payments,
      stats: {
        totalSpending,
        outstanding,
        totalBookings: bookings.length,
        completedBookings,
        cancelledBookings,
        totalOrders: orders.length,
        averageTransactionValue,
      },
      lastBooking,
      timeline: timeline.slice(0, 20),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create customer
// @route   POST /api/customers
// @access  Admin, Staff
const createCustomer = async (req, res, next) => {
  try {
    const existing = await Customer.findOne({ email: req.body.email?.toLowerCase(), isDeleted: false });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A customer with this email already exists' });
    }

    const customer = await Customer.create(customerData(req.body));

    await logAudit({
      user: req.user,
      action: 'CREATE',
      module: 'customer',
      recordId: customer._id,
      description: `Created customer: ${customer.name} (${customer.email})`
    });

    res.status(201).json({ success: true, message: 'Customer created', customer });
  } catch (error) {
    next(error);
  }
};

// @desc    Update customer
// @route   PUT /api/customers/:id
// @access  Admin, Staff
const updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      customerData(req.body),
      { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    await logAudit({
      user: req.user,
      action: 'UPDATE',
      module: 'customer',
      recordId: customer._id,
      description: `Updated customer details for: ${customer.name}`
    });

    res.json({ success: true, message: 'Customer updated', customer });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft delete customer
// @route   DELETE /api/customers/:id
// @access  Admin
const deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    await logAudit({
      user: req.user,
      action: 'DELETE',
      module: 'customer',
      recordId: customer._id,
      description: `Soft deleted customer: ${customer.name} (${customer.email})`
    });

    res.json({ success: true, message: 'Customer deleted safely' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer };