const Booking = require('../models/Booking');
const {customerScope} = require('../utils/access');
const schedule = require('../services/scheduling');
const Notification = require('../models/Notification');
const { emitNotification } = require('../utils/notify');
const { logAudit } = require('../utils/auditLogger');

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Admin, Staff
const getBookings = async (req, res, next) => {
  try {
    const { status, employee, service, startDate, endDate, page = 1, limit = 10, sortBy = 'date', sortOrder = 'desc' } = req.query;
    const query = { isDeleted: false,...await customerScope(req.user) };

    if (status) query.status = status;
    if (employee) query.employee = employee;
    if (service) query.service = service;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('customer', 'name email phone')
        .populate('service', 'name price duration')
        .populate('employee', 'name position')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      Booking.countDocuments(query)
    ]);

    res.json({
      success: true,
      bookings,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
// @access  Admin, Staff
const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, isDeleted: false,...await customerScope(req.user) })
      .populate('customer', 'name email phone')
      .populate('service', 'name price duration category')
      .populate('employee', 'name position');

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    res.json({ success: true, booking });
  } catch (error) {
    next(error);
  }
};

// @desc    Create booking with relational integrity verification
// @route   POST /api/bookings
// @access  Admin, Staff, Customer
const createBooking = async (req, res, next) => {
  try {
    const booking=await schedule(req);
    const {customer,service,date,price:bookingPrice}=booking;
    // Create notification
    const createdNotice = await Notification.create({
      title: 'New Booking Created',
      message: `New booking for ${customer.name} (${service.name}) scheduled on ${new Date(date).toLocaleDateString()}`,
      type: 'booking',
      link: `/bookings`,
    });
    emitNotification(req.app.get('io'), createdNotice);

    await logAudit({
      user: req.user,
      action: 'CREATE',
      module: 'booking',
      recordId: booking._id,
      description: `Created booking for ${customer.name} - ${service.name} (₹${bookingPrice})`
    });

    res.status(201).json({success:true, message:'Booking created', booking });
  } catch (error) {
    next(error);
  }
};

// @desc    Update booking
// @route   PUT /api/bookings/:id
// @access  Admin, Staff
const updateBooking = async (req, res, next) => {
  try {
    const existing = await Booking.findOne({ _id: req.params.id, isDeleted: false });
    if (!existing) return res.status(404).json({ success: false, message: 'Booking not found' });

    const oldStatus=existing.status;
    const booking=await schedule(req,existing);
    // Notify on status change
    if (req.body.status && req.body.status !== oldStatus) {
      const statusNotice = await Notification.create({
        title: `Booking ${req.body.status.toUpperCase()}`,
        message: `Booking for ${booking.customer?.name} (${booking.service?.name}) marked as ${req.body.status}`,
        type: 'booking',
        link: `/bookings`,
      });
      emitNotification(req.app.get('io'), statusNotice);

      await logAudit({
        user: req.user,
        action: 'STATUS_CHANGE',
        module: 'booking',
        recordId: booking._id,
        description: `Booking status changed from ${oldStatus} to ${req.body.status}`
      });
    } else {
      await logAudit({
        user: req.user,
        action: 'UPDATE',
        module: 'booking',
        recordId: booking._id,
        description: `Updated booking details for ${booking.customer?.name}`
      });
    }

    res.json({ success: true, message: 'Booking updated', booking });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft delete booking
// @route   DELETE /api/bookings/:id
// @access  Admin
const deleteBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true, deletedAt: new Date(), $unset:{slots:1}, $inc:{__v:1} },
      { new: true }
    );
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    await logAudit({
      user: req.user,
      action: 'DELETE',
      module: 'booking',
      recordId: booking._id,
      description: `Soft deleted booking ID: ${booking._id}`
    });

    res.json({ success: true, message: 'Booking deleted safely' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getBookings, getBookingById, createBooking, updateBooking, deleteBooking };
