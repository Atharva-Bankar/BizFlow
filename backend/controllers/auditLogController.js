const AuditLog = require('../models/AuditLog');
const { escapeRegex } = require('../utils/access');

// @desc    Get audit logs
// @route   GET /api/audit-logs
// @access  Admin
const getAuditLogs = async (req, res, next) => {
  try {
    const { module, action, search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (module) query.module = module;
    if (action) query.action = action;
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      query.$or = [
        { description: regex },
        { userName: regex }
      ];
    }

    const total = await AuditLog.countDocuments(query);
    const logs = await AuditLog.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('user', 'name email role');

    res.json({
      success: true,
      logs,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit) || 1,
        limit: Number(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAuditLogs };
