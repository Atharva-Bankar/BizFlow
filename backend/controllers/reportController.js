const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Booking = require('../models/Booking');
const Customer = require('../models/Customer');
const { getDateRangeFilter } = require('../utils/dateHelper');

const getDateRange = (filter, startDate, endDate) => {
  const { start, end } = getDateRangeFilter(filter, startDate, endDate);
  return { $gte: start, $lte: end };
};

// @desc    Revenue report
// @route   GET /api/reports/revenue
const getRevenueReport = async (req, res, next) => {
  try {
    const { filter = 'year', startDate, endDate } = req.query;
    const dateRange = getDateRange(filter, startDate, endDate);

    const data = await Payment.aggregate([
      { $match: { status: 'paid', paymentDate: dateRange } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$paymentDate' } }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const totalRevenue = data.reduce((s, d) => s + d.total, 0);
    res.json({ success: true, data, totalRevenue });
  } catch (error) { next(error); }
};

// @desc    Expense report
// @route   GET /api/reports/expenses
const getExpenseReport = async (req, res, next) => {
  try {
    const { filter = 'year', startDate, endDate } = req.query;
    const dateRange = getDateRange(filter, startDate, endDate);
    const expenseMatch = { isDeleted: false, status: 'approved', date: dateRange };

    const data = await Expense.aggregate([
      { $match: expenseMatch },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } }
    ]);

    const monthly = await Expense.aggregate([
      { $match: expenseMatch },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date' } }, total: { $sum: '$amount' } } },
      { $sort: { _id: 1 } }
    ]);

    const totalExpenses = data.reduce((s, d) => s + d.total, 0);
    res.json({ success: true, byCategory: data, monthly, totalExpenses });
  } catch (error) { next(error); }
};

// @desc    Profit report
// @route   GET /api/reports/profit
const getProfitReport = async (req, res, next) => {
  try {
    const { filter = 'year', startDate, endDate } = req.query;
    const dateRange = getDateRange(filter, startDate, endDate);

    const [revenueData, expenseData] = await Promise.all([
      Payment.aggregate([
        { $match: { status: 'paid', paymentDate: dateRange } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$paymentDate' } }, revenue: { $sum: '$amount' } } },
        { $sort: { _id: 1 } }
      ]),
      Expense.aggregate([
        { $match: { isDeleted: false, status: 'approved', date: dateRange } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date' } }, expenses: { $sum: '$amount' } } },
        { $sort: { _id: 1 } }
      ])
    ]);

    // Merge
    const months = [...new Set([...revenueData.map(r => r._id), ...expenseData.map(e => e._id)])].sort();
    const profitData = months.map(month => {
      const rev = revenueData.find(r => r._id === month)?.revenue || 0;
      const exp = expenseData.find(e => e._id === month)?.expenses || 0;
      return { month, revenue: rev, expenses: exp, profit: rev - exp };
    });

    res.json({ success: true, profitData });
  } catch (error) { next(error); }
};

// @desc    Booking report
// @route   GET /api/reports/bookings
const getBookingReport = async (req, res, next) => {
  try {
    const { filter = 'year', startDate, endDate } = req.query;
    const dateRange = getDateRange(filter, startDate, endDate);

    const [byStatus, byService, monthly] = await Promise.all([
      Booking.aggregate([
        { $match: { isDeleted: false, date: dateRange } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Booking.aggregate([
        { $match: { isDeleted: false, status: { $ne: 'cancelled' }, date: dateRange } },
        { $group: { _id: '$service', count: { $sum: 1 }, revenue: { $sum: '$price' } } },
        { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
        { $unwind: '$service' },
        { $project: { name: '$service.name', count: 1, revenue: 1 } },
        { $sort: { count: -1 } }, { $limit: 10 }
      ]),
      Booking.aggregate([
        { $match: { isDeleted: false, date: dateRange } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ])
    ]);

    res.json({ success: true, byStatus, byService, monthly });
  } catch (error) { next(error); }
};

// @desc    Customer report
// @route   GET /api/reports/customers
const getCustomerReport = async (req, res, next) => {
  try {
    const { filter = 'year', startDate, endDate } = req.query;
    const dateRange = getDateRange(filter, startDate, endDate);

    const [newCustomers, byStatus, topCustomers] = await Promise.all([
      Customer.aggregate([
        { $match: { isDeleted: false, createdAt: dateRange } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      Customer.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Payment.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: '$customer', totalSpent: { $sum: '$amount' } } },
        { $sort: { totalSpent: -1 } }, { $limit: 10 },
        { $lookup: { from: 'customers', localField: '_id', foreignField: '_id', as: 'customer' } },
        { $unwind: '$customer' },
        { $project: { name: '$customer.name', email: '$customer.email', totalSpent: 1 } }
      ])
    ]);

    const totalCustomers = await Customer.countDocuments({ isDeleted: false });
    res.json({ success: true, newCustomers, byStatus, topCustomers, totalCustomers });
  } catch (error) { next(error); }
};

module.exports = { getRevenueReport, getExpenseReport, getProfitReport, getBookingReport, getCustomerReport };
