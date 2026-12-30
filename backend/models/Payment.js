const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  invoice: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', required: true },
  amount: { type: Number, required: true, min: 0 },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'upi', 'bank-transfer'],
    required: true
  },
  paymentDate: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['paid', 'pending', 'failed', 'refunded'],
    default: 'paid'
  },
  reference: { type: String }, // transaction reference
  notes: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
