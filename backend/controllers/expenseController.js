const Expense = require('../models/Expense');
const { logAudit } = require('../utils/auditLogger');
const { escapeRegex } = require('../utils/access');

// @desc    Get all expenses
// @route   GET /api/expenses
// @access  Admin
const getExpenses = async (req, res, next) => {
  try {
    const { search, category, status, startDate, endDate, page = 1, limit = 10, sortBy = 'date', sortOrder = 'desc' } = req.query;
    const query = { isDeleted: false };

    if (category) query.category = category;
    if (status) query.status = status;
    if (search) query.title = { $regex: escapeRegex(search), $options: 'i' };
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

    const [expenses, total, categoryTotals] = await Promise.all([
      Expense.find(query).sort(sort).skip(skip).limit(Number(limit)),
      Expense.countDocuments(query),
      Expense.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } }
      ])
    ]);

    res.json({
      success: true,
      expenses,
      categoryTotals,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create expense
// @route   POST /api/expenses
// @access  Admin
const createExpense = async (req, res, next) => {
  try {
    const expense = await Expense.create(req.body);

    await logAudit({
      user: req.user,
      action: 'CREATE',
      module: 'expense',
      recordId: expense._id,
      description: `Created expense: ${expense.title} (₹${expense.amount}) in ${expense.category}`
    });

    res.status(201).json({ success: true, message: 'Expense added', expense });
  } catch (error) {
    next(error);
  }
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
// @access  Admin
const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      req.body,
      { new: true, runValidators: true }
    );
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });

    await logAudit({
      user: req.user,
      action: 'UPDATE',
      module: 'expense',
      recordId: expense._id,
      description: `Updated expense: ${expense.title}`
    });

    res.json({ success: true, message: 'Expense updated', expense });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft delete expense
// @route   DELETE /api/expenses/:id
// @access  Admin
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });

    await logAudit({
      user: req.user,
      action: 'DELETE',
      module: 'expense',
      recordId: expense._id,
      description: `Soft deleted expense: ${expense.title} (₹${expense.amount})`
    });

    res.json({ success: true, message: 'Expense deleted safely' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getExpenses, createExpense, updateExpense, deleteExpense };
