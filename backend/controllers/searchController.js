const Customer = require('../models/Customer');
const Employee = require('../models/Employee');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Order = require('../models/Order');
const Invoice = require('../models/Invoice');
const { escapeRegex } = require('../utils/access');

// @desc    Global search across multiple entities
// @route   GET /api/search?q=keyword
// @access  Protected
const globalSearch = async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    if (!q || q.length < 2) {
      return res.json({
        success: true,
        results: { customers: [], employees: [], services: [], bookings: [], orders: [], invoices: [] },
        totalCount: 0
      });
    }

    const regex = new RegExp(escapeRegex(q), 'i');
    if (req.user.role === 'customer') {
      const services = await Service.find({isDeleted:false, status:'active', $or:[{name:regex},{category:regex}]})
        .select('name category price duration').limit(5);
      return res.json({success:true, results:{services,customers:[],employees:[],bookings:[],orders:[],invoices:[]},totalCount:services.length});
    }

    const [matchingCustomers, matchingServices] = await Promise.all([
      Customer.find({ isDeleted: false, name: regex }).select('_id').limit(50),
      Service.find({ isDeleted: false, name: regex }).select('_id').limit(50),
    ]);
    const bookingMatch = [];
    if (matchingCustomers.length) bookingMatch.push({ customer: { $in: matchingCustomers.map(c => c._id) } });
    if (matchingServices.length) bookingMatch.push({ service: { $in: matchingServices.map(s => s._id) } });

    const [customers, employees, services, bookings, orders, invoices] = await Promise.all([
      Customer.find({ isDeleted: false, $or: [{ name: regex }, { email: regex }, { phone: regex }] })
        .select('name email phone city')
        .limit(5),

      Employee.find({ isDeleted: false, $or: [{ name: regex }, { email: regex }, { position: regex }, { department: regex }] })
        .select('name email position department')
        .limit(5),

      Service.find({ isDeleted: false, $or: [{ name: regex }, { category: regex }] })
        .select('name category price duration')
        .limit(5),

      bookingMatch.length
        ? Booking.find({ isDeleted: false, $or: bookingMatch })
            .populate({ path: 'customer', select: 'name' })
            .populate({ path: 'service', select: 'name' })
            .sort({ date: -1 })
            .limit(5)
        : Promise.resolve([]),

      Order.find({ $or: [{ orderNumber: regex }] })
        .populate('customer', 'name')
        .select('orderNumber totalAmount status customer')
        .limit(5),

      Invoice.find({ isDeleted: false, $or: [{ invoiceNumber: regex }] })
        .populate('customer', 'name')
        .select('invoiceNumber total paymentStatus customer')
        .limit(5),
    ]);

    const totalCount =
      customers.length + employees.length + services.length +
      bookings.length + orders.length + invoices.length;

    res.json({
      success: true,
      results: { customers, employees, services, bookings, orders, invoices },
      totalCount
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { globalSearch };
