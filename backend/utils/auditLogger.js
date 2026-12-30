const AuditLog = require('../models/AuditLog');

const logAudit = async ({ user, action, module, recordId, description, metadata = {} }) => {
  try {
    await AuditLog.create({
      user: user?._id || user || null,
      userName: user?.name || (typeof user === 'string' ? user : 'System'),
      action,
      module,
      recordId: recordId ? String(recordId) : null,
      description,
      metadata
    });
  } catch (error) {
    console.error('Audit Log Error (non-blocking):', error.message);
  }
};

module.exports = { logAudit };
