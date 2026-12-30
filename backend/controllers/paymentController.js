const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const Customer = require('../models/Customer');
const Notification = require('../models/Notification');
const { emitNotification } = require('../utils/notify');
const { logAudit } = require('../utils/auditLogger');

// @desc    Get all payments
// @route   GET /api/payments
// @access  Admin, Staff, Customer
const getPayments = async (req, res, next) => {
  try {
    const {
      status,
      paymentMethod,
      page = 1,
      limit = 10,
      sortBy = 'paymentDate',
      sortOrder = 'desc',
    } = req.query;
    const query = {};

    if (status) query.status = status;
    if (paymentMethod) query.paymentMethod = paymentMethod;

    // Customer role restriction
    if (req.user.role === 'customer') {
      const customerDoc = await Customer.findOne({ user: req.user._id, isDeleted: false, status: 'active' });
      if (customerDoc) {
        query.customer = customerDoc._id;
      } else {
        return res.json({
          success: true,
          payments: [],
          summary: { totalReceived: 0, totalPending: 0, totalRefunded: 0 },
          pagination: { total: 0, page: 1, limit: 10, pages: 1 },
        });
      }
    }

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [payments, total, allPayments] = await Promise.all([
      Payment.find(query)
        .populate('customer', 'name email')
        .populate('invoice', 'invoiceNumber total paidAmount')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      Payment.countDocuments(query),
      Payment.find(query),
    ]);

    // Financial calculations from actual records
    const totalReceived = allPayments
      .filter((p) => p.status === 'paid')
      .reduce((s, p) => s + (p.amount || 0), 0);
    const totalPending = allPayments
      .filter((p) => p.status === 'pending')
      .reduce((s, p) => s + (p.amount || 0), 0);
    const totalRefunded = allPayments
      .filter((p) => p.status === 'refunded')
      .reduce((s, p) => s + (p.amount || 0), 0);

    res.json({
      success: true,
      payments,
      summary: { totalReceived, totalPending, totalRefunded },
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) || 1 },
    });
  } catch (error) {
    next(error);
  }
};

const { fail, fields } = require('../utils/access');

// All changes to the ledger and its cached invoice balance commit or roll back together.
function savePayment(edit) {
  return async (req, res, next) => {
    try {
      let payment;
      let createdNotice;
      await Payment.db.transaction(async (session) => {
        const entry = edit
          ? await Payment.findById(req.params.id).session(session)
          : new Payment({ invoice: req.body.invoice, paymentMethod: 'cash' });
        if (!entry) fail(404, 'Payment not found');
        if (req.body.invoice && !entry.invoice?.equals(req.body.invoice))
          fail(400, 'Cannot reassign payments');
        const invoice = await Invoice.findOne({ _id: entry.invoice, isDeleted: false }).session(session);
        if (!invoice || invoice.paymentStatus === 'cancelled') fail(400, 'Choose an active invoice');
        if (req.body.customer && !invoice.customer.equals(req.body.customer))
          fail(400, 'Invoice belongs to a different customer');
        entry.customer = invoice.customer;
        entry.set(
          fields(req.body, ['amount', 'paymentMethod', 'paymentDate', 'status', 'notes', 'reference'])
        );
        const cents = Math.round(entry.amount * 100);
        if (!(cents > 0) || !Number.isSafeInteger(cents) || cents / 100 !== entry.amount)
          fail(400, 'Enter a positive amount with up to two decimals');
        await entry.save({ session });
        const entries = await Payment.find({ invoice: invoice._id, status: 'paid' })
          .select('amount')
          .session(session);
        const paid = entries.reduce((sum, row) => sum + Math.round(row.amount * 100), 0);
        const total = Math.round(invoice.total * 100);
        if (paid > total) fail(400, 'Payment exceeds outstanding invoice balance');
        await Invoice.updateOne(
          { _id: invoice._id },
          {
            $inc: { __v: 1 },
            $set: { paidAmount: paid / 100, paymentStatus: paid === total ? 'paid' : 'pending' },
          },
          { session }
        );
        if (entry.status === 'paid') {
          [createdNotice] = await Notification.create(
            [
              {
                title: 'Payment recorded',
                message: 'Payment for ' + invoice.invoiceNumber,
                type: 'payment',
                link: '/payments',
              },
            ],
            { session }
          );
        }
        payment = entry;
      });
      emitNotification(req.app.get('io'), createdNotice);
      await logAudit({
        user: req.user,
        action: edit ? 'UPDATE' : 'PAYMENT_RECORDED',
        module: 'payment',
        recordId: payment._id,
        description: 'Payment ' + payment.id,
      });
      await payment.populate([
        { path: 'invoice', select: 'invoiceNumber total' },
        { path: 'customer', select: 'name email' },
      ]);
      res.status(edit ? 200 : 201).json({ success: true, payment });
    } catch (e) {
      next(e);
    }
  };
}
module.exports = { getPayments, createPayment: savePayment(false), updatePayment: savePayment(true) };
