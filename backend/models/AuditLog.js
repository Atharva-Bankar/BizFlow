const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  userName: {
    type: String,
    default: 'System'
  },
  action: {
    type: String,
    required: true,
    enum: ['LOGIN', 'LOGOUT', 'CREATE', 'UPDATE', 'DELETE', 'STATUS_CHANGE', 'DOWNLOAD_PDF', 'PAYMENT_RECORDED']
  },
  module: {
    type: String,
    required: true,
    enum: ['auth', 'customer', 'employee', 'service', 'booking', 'order', 'invoice', 'payment', 'expense', 'task', 'settings']
  },
  recordId: {
    type: String,
    default: null
  },
  description: {
    type: String,
    required: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, { timestamps: true });

// Add index on module, action, and createdAt for lightning-fast queries
auditLogSchema.index({ module: 1, action: 1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
