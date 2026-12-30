const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  address: { type: String, trim: true },
  city: { type: String, trim: true },
  state: { type: String, trim: true },
  dateOfBirth: { type: Date },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  notes: { type: String },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // optional link to user account
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

customerSchema.index({ name: 'text', email: 1, phone: 1 });
customerSchema.index({ isDeleted: 1 });

module.exports = mongoose.model('Customer', customerSchema);