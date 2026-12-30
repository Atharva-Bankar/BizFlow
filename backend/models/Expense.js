const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['salary', 'rent', 'utilities', 'marketing', 'equipment', 'software', 'travel', 'other'],
    required: true
  },
  amount: { type: Number, required: true, min: 0 },
  date: { type: Date, required: true, default: Date.now },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'bank-transfer', 'upi'],
    default: 'cash'
  },
  description: { type: String },
  status: { type: String, enum: ['approved', 'pending', 'rejected'], default: 'approved' },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

expenseSchema.index({ date: 1, category: 1 });
expenseSchema.index({ isDeleted: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
