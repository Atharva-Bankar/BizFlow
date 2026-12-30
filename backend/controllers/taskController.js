const Employee = require('../models/Employee');
const { fail, fields } = require('../utils/access');
const staffScope = async user => {
  if (user.role === 'admin') return {};
  const employee = await Employee.findOne({user:user._id,status:'active',isDeleted:false});
  return {assignedTo:employee?._id || {$in:[]}};
};
const Task = require('../models/Task');

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Admin, Staff
const getTasks = async (req, res, next) => {
  try {
    const { status, priority, assignedTo, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assignedTo) query.assignedTo = assignedTo;
    Object.assign(query, await staffScope(req.user));

    const [tasks, total] = await Promise.all([
      Task.find(query)
        .populate('assignedTo', 'name position')
        .populate('assignedBy', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit).limit(Number(limit)),
      Task.countDocuments(query)
    ]);

    res.json({ success: true, tasks, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) || 1 } });
  } catch (error) {
    next(error);
  }
};

// @desc    Create task
// @route   POST /api/tasks
// @access  Admin
const createTask = async (req, res, next) => {
  try {
    const input = fields(req.body, ['title', 'description', 'assignedTo', 'priority', 'status', 'dueDate']);
    if (input.assignedTo && !await Employee.exists({ _id: input.assignedTo, isDeleted: false, status: 'active' })) {
      fail(400, 'Choose an active employee');
    }
    const task = await Task.create({ ...input, assignedBy: req.user._id });
    const populated = await Task.findById(task._id).populate('assignedTo', 'name').populate('assignedBy', 'name');
    res.status(201).json({ success: true, message: 'Task created', task: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Admin, Staff
const updateTask = async (req, res, next) => {
  try {
    const update = req.user.role === 'admin'
      ? fields(req.body, ['title', 'description', 'assignedTo', 'priority', 'status', 'dueDate'])
      : fields(req.body, ['status']);
    if (req.user.role !== 'admin' && update.status === undefined) {
      fail(400, 'Status is required');
    }
    if (update.assignedTo && !await Employee.exists({ _id: update.assignedTo, isDeleted: false, status: 'active' })) {
      fail(400, 'Choose an active employee');
    }
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, ...await staffScope(req.user) },
      update,
      { new: true, runValidators: true }
    )
      .populate('assignedTo', 'name position')
      .populate('assignedBy', 'name');
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, message: 'Task updated', task });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Admin
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, message: 'Task deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getTasks, createTask, updateTask, deleteTask };
