const Service = require('../models/Service');
const Booking = require('../models/Booking');
const { logAudit } = require('../utils/auditLogger');
const { escapeRegex } = require('../utils/access');

// @desc    Get all services
// @route   GET /api/services
// @access  All authenticated
const getServices = async (req, res, next) => {
  try {
    const { search, category, status, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const query = { isDeleted: false };

    if (search) query.name = { $regex: escapeRegex(search), $options: 'i' };
    if (category) query.category = { $regex: escapeRegex(category), $options: 'i' };
    if (req.user.role === 'customer') query.status = 'active';
    else if (status) query.status = status;

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [services, total] = await Promise.all([
      Service.find(query).sort(sort).skip(skip).limit(Number(limit)),
      Service.countDocuments(query)
    ]);

    res.json({
      success: true,
      services,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get service by ID
// @route   GET /api/services/:id
// @access  All authenticated
const getServiceById = async (req, res, next) => {
  try {
    const service = await Service.findOne({ _id: req.params.id, isDeleted: false, ...(req.user.role === 'customer' && {status:'active'}) });
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    if (req.user.role === 'customer') return res.json({success:true,service});
    const bookings = await Booking.find({ service: service._id, isDeleted: false, status: { $ne: 'cancelled' } });
    const completedBookings = bookings.filter(b => b.status === 'completed');
    const totalRevenue = completedBookings.reduce((sum, b) => sum + (b.price || 0), 0);

    res.json({
      success: true,
      service,
      stats: {
        totalBookings: bookings.length,
        completedBookings: completedBookings.length,
        totalRevenue,
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create service
// @route   POST /api/services
// @access  Admin
const createService = async (req, res, next) => {
  try {
    const service = await Service.create(req.body);

    await logAudit({
      user: req.user,
      action: 'CREATE',
      module: 'service',
      recordId: service._id,
      description: `Created service: ${service.name} (₹${service.price})`
    });

    res.status(201).json({ success: true, message: 'Service created', service });
  } catch (error) {
    next(error);
  }
};

// @desc    Update service
// @route   PUT /api/services/:id
// @access  Admin
const updateService = async (req, res, next) => {
  try {
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      req.body,
      { new: true, runValidators: true }
    );
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    await logAudit({
      user: req.user,
      action: 'UPDATE',
      module: 'service',
      recordId: service._id,
      description: `Updated service: ${service.name}`
    });

    res.json({ success: true, message: 'Service updated', service });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft delete service
// @route   DELETE /api/services/:id
// @access  Admin
const deleteService = async (req, res, next) => {
  try {
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    await logAudit({
      user: req.user,
      action: 'DELETE',
      module: 'service',
      recordId: service._id,
      description: `Soft deleted service: ${service.name}`
    });

    res.json({ success: true, message: 'Service deleted safely' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getServices, getServiceById, createService, updateService, deleteService };
