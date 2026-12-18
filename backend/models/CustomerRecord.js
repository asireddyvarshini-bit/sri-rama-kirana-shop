const mongoose = require('mongoose');

const customerRecordSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    pendingAmount: { type: Number, required: true, min: 0, default: 0 },
    notes: { type: String, default: '' },
    isSettled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CustomerRecord', customerRecordSchema);
