const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  slots: { type: [String], default: undefined, select: false },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  date: { type: Date, required: true },
  time: { type: String, required: true }, // e.g. "10:30"
  duration: { type: Number }, // minutes, defaults from service
  price: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  notes: { type: String },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
}, { timestamps: true, optimisticConcurrency:true });

bookingSchema.index({ slots: 1 }, { unique:true, sparse:true });
bookingSchema.index({ date: 1, status: 1 });
bookingSchema.index({ isDeleted: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
