const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  position: { type: String, required: true, trim: true },
  department: { type: String, required: true, trim: true },
  salary: { type: Number, default: 0, min: 0 },
  joiningDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['active', 'inactive', 'on-leave'], default: 'active' },
  address: { type: String, trim: true },
  skills: [{ type: String, trim: true }],
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // linked staff user account
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

employeeSchema.index({ name: 'text', email: 1 });
employeeSchema.index({ isDeleted: 1 });

module.exports = mongoose.model('Employee', employeeSchema);
