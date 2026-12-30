const Employee = require('../models/Employee');
const Booking = require('../models/Booking');
const Task = require('../models/Task');
const { logAudit } = require('../utils/auditLogger');
const { escapeRegex } = require('../utils/access');

// @desc    Get all employees
// @route   GET /api/employees
// @access  Admin, Staff
const getEmployees = async (req, res, next) => {
  try {
    const { search, status, department, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const query = { isDeleted: false };

    if (search) {
      const pattern = escapeRegex(search);
      query.$or = [
        { name: { $regex: pattern, $options: 'i' } },
        { email: { $regex: pattern, $options: 'i' } },
        { position: { $regex: pattern, $options: 'i' } },
      ];
    }
    if (status) query.status = status;
    if (department) query.department = { $regex: escapeRegex(department), $options: 'i' };

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [employees, total] = await Promise.all([
      Employee.find(query).select(req.user.role==='admin'?'':'-salary -address').sort(sort).skip(skip).limit(Number(limit)),
      Employee.countDocuments(query)
    ]);

    res.json({
      success: true,
      employees,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get employee by ID with performance analytics
// @route   GET /api/employees/:id
// @access  Admin, Staff
const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ _id: req.params.id, isDeleted: false }).select(req.user.role==='admin'?'':'-salary -address');
    if (employee && req.user.role !== 'admin') return res.json({success:true,employee,bookings:[],tasks:[],stats:{}});
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    const [bookings, tasks] = await Promise.all([
      Booking.find({ employee: employee._id, isDeleted: false })
        .populate('customer', 'name phone email')
        .populate('service', 'name price category duration')
        .sort({ date: -1 }),
      Task.find({ assignedTo: employee._id }).sort({ createdAt: -1 })
    ]);

    const completedBookings = bookings.filter(b => b.status === 'completed');
    const cancelledBookings = bookings.filter(b => b.status === 'cancelled');
    const pendingBookings = bookings.filter(b => b.status === 'pending');
    const inProgressBookings = bookings.filter(b => b.status === 'in-progress');
    const confirmedBookings = bookings.filter(b => b.status === 'confirmed');

    const completedTasks = tasks.filter(t => t.status === 'completed');
    const pendingTasks = tasks.filter(t => t.status === 'pending' || t.status === 'in-progress');

    const totalRevenue = completedBookings.reduce((sum, b) => sum + (b.price || 0), 0);
    const completionRate = bookings.length > 0
      ? Math.round((completedBookings.length / bookings.length) * 100)
      : 0;

    res.json({
      success: true,
      employee,
      bookings,
      tasks,
      stats: {
        totalBookings: bookings.length,
        completedBookings: completedBookings.length,
        cancelledBookings: cancelledBookings.length,
        pendingBookings: pendingBookings.length + confirmedBookings.length,
        inProgressBookings: inProgressBookings.length,
        totalTasks: tasks.length,
        completedTasks: completedTasks.length,
        pendingTasks: pendingTasks.length,
        totalRevenue,
        completionRate,
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create employee
// @route   POST /api/employees
// @access  Admin
const createEmployee = async (req, res, next) => {
  try {
    const existing = await Employee.findOne({ email: req.body.email?.toLowerCase(), isDeleted: false });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An employee with this email already exists' });
    }

    const employee = await Employee.create(req.body);

    await logAudit({
      user: req.user,
      action: 'CREATE',
      module: 'employee',
      recordId: employee._id,
      description: `Added new employee: ${employee.name} as ${employee.position}`
    });

    res.status(201).json({ success: true, message: 'Employee created', employee });
  } catch (error) {
    next(error);
  }
};

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Admin
const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      req.body,
      { new: true, runValidators: true }
    );
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    await logAudit({
      user: req.user,
      action: 'UPDATE',
      module: 'employee',
      recordId: employee._id,
      description: `Updated employee record for: ${employee.name}`
    });

    res.json({ success: true, message: 'Employee updated', employee });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft delete employee
// @route   DELETE /api/employees/:id
// @access  Admin
const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    await logAudit({
      user: req.user,
      action: 'DELETE',
      module: 'employee',
      recordId: employee._id,
      description: `Soft deleted employee: ${employee.name}`
    });

    res.json({ success: true, message: 'Employee deleted safely' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getEmployees, getEmployeeById, createEmployee, updateEmployee, deleteEmployee };
