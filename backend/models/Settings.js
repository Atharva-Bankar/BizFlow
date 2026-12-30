const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  businessName: { type: String, default: 'BizFlow Solutions' },
  email: { type: String, default: 'info@bizflow.com' },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  logo: { type: String, default: '' },
  currency: { type: String, default: 'INR' },
  currencySymbol: { type: String, default: '₹' },
  taxRate: { type: Number, default: 18 },
  notificationsEnabled: { type: Boolean, default: true },
  theme: { type: String, enum: ['light', 'dark'], default: 'light' },
}, { timestamps: true });

module.exports = mongoose.model('Settings', settingsSchema);
