const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Booking = require('../models/Booking');
const Customer = require('../models/Customer');
const Employee = require('../models/Employee');
const Invoice = require('../models/Invoice');
const { getDateRangeFilter } = require('../utils/dateHelper');

// @desc    Get dashboard stat cards with optional date range
// @route   GET /api/dashboard/stats
// @access  Admin, Staff
const getDashboardStats = async (req, res, next) => {
  try {
    const { range, startDate: customStart, endDate: customEnd } = req.query;
    let paymentFilter = { status: 'paid' };
    let expenseFilter = { isDeleted: false, status: 'approved' };
    let bookingFilter = { isDeleted: false };

    if (range) {
      const { start, end } = getDateRangeFilter(range, customStart, customEnd);
      paymentFilter.paymentDate = { $gte: start, $lte: end };
      expenseFilter.date = { $gte: start, $lte: end };
      bookingFilter.date = { $gte: start, $lte: end };
    }

    const [
      totalCustomers,
      totalEmployees,
      totalBookings,
      payments,
      expenses,
      completedOrders,
      invoices,
    ] = await Promise.all([
      Customer.countDocuments({ isDeleted: false }),
      Employee.countDocuments({ isDeleted: false, status: 'active' }),
      Booking.countDocuments(bookingFilter),
      Payment.find(paymentFilter),
      Expense.find(expenseFilter),
      Booking.countDocuments({ ...bookingFilter, status: 'completed' }),
      Invoice.find({ isDeleted: false }),
    ]);

    const totalRevenue = payments.reduce((s, p) => s + (p.amount || 0), 0);
    const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const netProfit = totalRevenue - totalExpenses;

    const paidInvoices = invoices.filter(i => i.paymentStatus === 'paid');
    const pendingInvoices = invoices.filter(i => i.paymentStatus === 'pending');
    const overdueInvoices = invoices.filter(i => i.paymentStatus === 'overdue');

    const pendingPayments = pendingInvoices.reduce((s, i) => s + Math.max(0, (i.total || 0) - (i.paidAmount || 0)), 0);
    const overdueAmount = overdueInvoices.reduce((s, i) => s + Math.max(0, (i.total || 0) - (i.paidAmount || 0)), 0);

    res.json({
      success: true,
      stats: {
        totalRevenue,
        totalExpenses,
        netProfit,
        totalCustomers,
        totalEmployees,
        totalBookings,
        pendingPayments,
        completedOrders,
        financial: {
          paidInvoicesCount: paidInvoices.length,
          paidInvoicesAmount: paidInvoices.reduce((s, i) => s + (i.total || 0), 0),
          pendingInvoicesCount: pendingInvoices.length,
          pendingInvoicesAmount: pendingPayments,
          overdueInvoicesCount: overdueInvoices.length,
          overdueInvoicesAmount: overdueAmount
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get revenue & expense chart data
// @route   GET /api/dashboard/revenue
// @access  Admin, Staff
const getRevenueData = async (req, res, next) => {
  try {
    const { period = 'monthly' } = req.query;
    const now = new Date();
    let startDate;

    if (period === 'weekly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    } else {
      startDate = new Date(now.getFullYear(), 0, 1); // start of current year
    }

    const [revenueData, expenseData, paymentMethodDist, expenseCategories] = await Promise.all([
      Payment.aggregate([
        { $match: { status: 'paid', paymentDate: { $gte: startDate } } },
        {
          $group: {
            _id: period === 'weekly'
              ? { $dateToString: { format: '%Y-%m-%d', date: '$paymentDate' } }
              : { $dateToString: { format: '%Y-%m', date: '$paymentDate' } },
            revenue: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      Expense.aggregate([
        { $match: { isDeleted: false, status: 'approved', date: { $gte: startDate } } },
        {
          $group: {
            _id: period === 'weekly'
              ? { $dateToString: { format: '%Y-%m-%d', date: '$date' } }
              : { $dateToString: { format: '%Y-%m', date: '$date' } },
            expenses: { $sum: '$amount' }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      Payment.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: '$paymentMethod', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } }
      ]),

      Expense.aggregate([
        { $match: { isDeleted: false, status: 'approved' } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } }
      ])
    ]);

    res.json({
      success: true,
      revenueData,
      expenseData,
      paymentMethodDist,
      expenseCategories
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get booking chart data
// @route   GET /api/dashboard/bookings
// @access  Admin, Staff
const getBookingData = async (req, res, next) => {
  try {
    const bookingsByStatus = await Booking.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const newCustomers = await Customer.aggregate([
      { $match: { isDeleted: false, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({ success: true, bookingsByStatus, newCustomers });
  } catch (error) {
    next(error);
  }
};

// @desc    Get recent bookings, transactions, popular services, employee workload
// @route   GET /api/dashboard/recent
// @access  Admin, Staff
const getRecentData = async (req, res, next) => {
  try {
    const [recentBookings, recentPayments, popularServices, employeeWorkload] = await Promise.all([
      Booking.find({ isDeleted: false })
        .populate('customer', 'name email')
        .populate('service', 'name price')
        .populate('employee', 'name position')
        .sort({ createdAt: -1 })
        .limit(8),

      Payment.find({ status: 'paid' })
        .populate('customer', 'name email')
        .populate('invoice', 'invoiceNumber')
        .sort({ paymentDate: -1 })
        .limit(8),

      Booking.aggregate([
        { $match: { isDeleted: false, status: { $ne: 'cancelled' } } },
        { $group: { _id: '$service', totalBookings: { $sum: 1 }, totalRevenue: { $sum: '$price' } } },
        { $sort: { totalBookings: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
        { $unwind: '$service' },
        { $project: { name: '$service.name', totalBookings: 1, totalRevenue: 1 } }
      ]),

      Booking.aggregate([
        { $match: { isDeleted: false, employee: { $exists: true, $ne: null } } },
        {
          $group: {
            _id: '$employee',
            totalBookings: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
          }
        },
        { $limit: 5 },
        { $lookup: { from: 'employees', localField: '_id', foreignField: '_id', as: 'employee' } },
        { $unwind: '$employee' },
        { $project: { name: '$employee.name', position: '$employee.position', totalBookings: 1, completed: 1 } }
      ]),
    ]);

    res.json({ success: true, recentBookings, recentPayments, popularServices, employeeWorkload });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats, getRevenueData, getBookingData, getRecentData };
