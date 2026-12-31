const { customerScope, fail, fields, escapeRegex } = require('../utils/access');
const Invoice = require('../models/Invoice');
const Customer = require('../models/Customer');
const Booking = require('../models/Booking');
const Order = require('../models/Order');
const Notification = require('../models/Notification');
const { emitNotification } = require('../utils/notify');
const generateInvoicePDF = require('../services/pdfService');
const { logAudit } = require('../utils/auditLogger');

function calculateInvoiceTotals(rawItems, rawTaxRate, rawDiscount) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    fail(400, 'Invoice must contain at least one line item');
  }
  const items = rawItems.map((item) => {
    const qty = Number(item?.quantity);
    const prc = Number(item?.price);
    if (!Number.isFinite(qty) || qty < 1) fail(400, 'Item quantity must be at least 1');
    if (!Number.isFinite(prc) || prc < 0) fail(400, 'Item price must be a non-negative number');
    return {
      description: (typeof item?.description === 'string' && item.description.trim()) || 'Service/Product',
      quantity: qty,
      price: prc,
      total: Math.round(qty * prc * 100) / 100,
    };
  });

  const subtotal = Math.round(items.reduce((sum, item) => sum + item.total, 0) * 100) / 100;
  const taxRate = Number(rawTaxRate ?? 0);
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
    fail(400, 'Tax rate must be between 0 and 100');
  }
  const taxAmount = Math.round(((subtotal * taxRate) / 100) * 100) / 100;
  const discount = Number(rawDiscount ?? 0);
  if (!Number.isFinite(discount) || discount < 0) {
    fail(400, 'Discount must be a non-negative number');
  }
  const gross = Math.round((subtotal + taxAmount) * 100) / 100;
  if (discount > gross) {
    fail(400, 'Discount cannot exceed invoice subtotal plus tax');
  }
  const total = Math.round((gross - discount) * 100) / 100;
  return { items, subtotal, taxRate, taxAmount, discount, total };
}

// @desc    Get all invoices
// @route   GET /api/invoices
// @access  Admin, Staff, Customer
const getInvoices = async (req, res, next) => {
  try {
    const { search, paymentStatus, page = 1, limit = 10, sortBy = 'invoiceDate', sortOrder = 'desc' } = req.query;
    const query = { isDeleted: false };

    if (paymentStatus) query.paymentStatus = paymentStatus;

    // Customers only see their own invoices
    if (req.user.role === 'customer') {
      const customerDoc = await Customer.findOne({ user: req.user._id, isDeleted: false, status:'active' });
      if (customerDoc) {
        query.customer = customerDoc._id;
      } else {
        return res.json({ success: true, invoices: [], pagination: { total: 0, page: 1, limit: 10, pages: 1 } });
      }
    }

    if (search) {
      const pattern = escapeRegex(search);
      query.$or = [
        { invoiceNumber: { $regex: pattern, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [invoices, total] = await Promise.all([
      Invoice.find(query)
        .populate('customer', 'name email phone')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      Invoice.countDocuments(query)
    ]);

    res.json({
      success: true,
      invoices,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get invoice by ID
// @route   GET /api/invoices/:id
// @access  Admin, Staff, Customer
const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, isDeleted: false,...await customerScope(req.user) })
      .populate('customer', 'name email phone address city state')
      .populate({path:'booking',match:await customerScope(req.user)})
      .populate({path:'order',match:await customerScope(req.user)});

    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, invoice });
  } catch (error) {
    next(error);
  }
};

// @desc    Create invoice with strict backend financial calculation
// @route   POST /api/invoices
// @access  Admin, Staff
const createInvoice = async (req, res, next) => {
  try {
    const { customer: customerId, items = [], taxRate = 0, discount = 0, dueDate, notes, booking, order } = req.body;

    // Verify Customer exists and is not deleted
    const customer = await Customer.findOne({ _id: customerId, isDeleted: false });
    if (!customer) {
      return res.status(400).json({ success: false, message: 'Cannot create invoice: Customer does not exist or has been deleted' });
    }

    // Verify booking/order references match customer when provided
    if (booking) {
      const ownedBooking = await Booking.exists({ _id: booking, customer: customer._id, isDeleted: false });
      if (!ownedBooking) fail(400, 'Linked booking does not belong to this customer');
    }
    if (order) {
      const ownedOrder = await Order.exists({ _id: order, customer: customer._id });
      if (!ownedOrder) fail(400, 'Linked order does not belong to this customer');
    }

    // Critical financial calculations enforced by backend
    const { items: validatedItems, subtotal, taxRate: parsedTaxRate, taxAmount, discount: parsedDiscount, total } =
      calculateInvoiceTotals(items, taxRate, discount);

    const invoice = await Invoice.create({
      customer: customer._id,
      booking: booking || null,
      order: order || null,
      invoiceDate:req.body.invoiceDate || new Date(),
      dueDate: dueDate || new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      items: validatedItems,
      subtotal,
      taxRate: parsedTaxRate,
      taxAmount,
      discount: parsedDiscount,
      total,
      paidAmount: 0,
      paymentStatus: 'pending',
      notes
    });

    const createdNotice = await Notification.create({
      title: 'Invoice Generated',
      message: `Invoice ${invoice.invoiceNumber} for ₹${total.toLocaleString('en-IN')} created for ${customer.name}`,
      type: 'invoice',
      link: `/invoices`,
    });
    emitNotification(req.app.get('io'), createdNotice);

    await logAudit({
      user: req.user,
      action: 'CREATE',
      module: 'invoice',
      recordId: invoice._id,
      description: `Generated invoice ${invoice.invoiceNumber} for ${customer.name} (₹${total})`
    });

    const populated = await Invoice.findById(invoice._id).populate('customer', 'name email');
    res.status(201).json({ success: true, message: 'Invoice created successfully', invoice: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update invoice
// @route   PUT /api/invoices/:id
// @access  Admin, Staff
const updateInvoice = async (req, res, next) => {
  try {
    const existing = await Invoice.findOne({ _id: req.params.id, isDeleted: false });
    if (!existing) return res.status(404).json({ success: false, message: 'Invoice not found' });

    if (req.body.customer && !existing.customer.equals(req.body.customer)) fail(400,'Invoice customer cannot change');
    req.body=fields(req.body,['items','taxRate','discount','dueDate','notes','invoiceDate']);
    req.body.items ??= existing.items;
    const totals = calculateInvoiceTotals(
      req.body.items,
      req.body.taxRate !== undefined ? req.body.taxRate : existing.taxRate,
      req.body.discount !== undefined ? req.body.discount : existing.discount
    );
    if (totals.total < existing.paidAmount) fail(400, 'Refund excess payments before reducing total');
    Object.assign(req.body, totals);

    // Update payment status based on paidAmount vs new total (preserve cancelled)
    if (existing.paymentStatus !== 'cancelled') {
      if (existing.paidAmount > 0 && existing.paidAmount >= totals.total) {
        req.body.paymentStatus = 'paid';
      } else if (totals.total === 0) {
        req.body.paymentStatus = 'pending';
      } else if (existing.paidAmount > 0 || existing.paymentStatus === 'paid') {
        req.body.paymentStatus = 'pending';
      }
    }

    const invoice = await Invoice.findOneAndUpdate({_id:existing._id,__v:existing.__v,isDeleted:false}, {$set:req.body,$inc:{__v:1}}, { new: true, runValidators: true })
      .populate('customer', 'name email');
    if (!invoice) fail(409,'Invoice changed; refresh first');

    await logAudit({
      user: req.user,
      action: 'UPDATE',
      module: 'invoice',
      recordId: invoice._id,
      description: `Updated invoice ${invoice.invoiceNumber}`
    });

    res.json({ success: true, message: 'Invoice updated', invoice });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft delete invoice
// @route   DELETE /api/invoices/:id
// @access  Admin
const deleteInvoice = async (req, res, next) => {
  try {
    const existing = await Invoice.findOne({ _id: req.params.id, isDeleted: false });
    if (!existing) return res.status(404).json({ success: false, message: 'Invoice not found' });
    if (existing.paidAmount > 0) {
      return res.status(400).json({ success: false, message: 'Cannot delete an invoice with recorded payments. Refund payments first.' });
    }
    const invoice = await Invoice.findOneAndUpdate(
      { _id: existing._id, isDeleted: false, paidAmount: 0 },
      { isDeleted: true, deletedAt: new Date(), $inc: { __v: 1 } },
      { new: true }
    );
    if (!invoice) return res.status(409).json({ success: false, message: 'Invoice changed; refresh first' });

    await logAudit({
      user: req.user,
      action: 'DELETE',
      module: 'invoice',
      recordId: invoice._id,
      description: `Soft deleted invoice ${invoice.invoiceNumber}`
    });

    res.json({ success: true, message: 'Invoice deleted safely' });
  } catch (error) {
    next(error);
  }
};

// @desc    Download invoice as PDF
// @route   GET /api/invoices/:id/pdf
// @access  Admin, Staff, Customer
const downloadInvoicePDF = async (req, res, next) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, isDeleted: false,...await customerScope(req.user) })
      .populate('customer', 'name email phone address city state');
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

    await logAudit({
      user: req.user,
      action: 'DOWNLOAD_PDF',
      module: 'invoice',
      recordId: invoice._id,
      description: `Downloaded PDF for invoice ${invoice.invoiceNumber}`
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);

    const doc = generateInvoicePDF(invoice);
    doc.pipe(res);
    doc.end();
  } catch (error) {
    next(error);
  }
};

module.exports = { getInvoices, getInvoiceById, createInvoice, updateInvoice, deleteInvoice, downloadInvoicePDF };
