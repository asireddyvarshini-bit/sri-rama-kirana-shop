const mongoose = require('mongoose');

const CATEGORIES = [
  'Rice & Grains',
  'Dal & Pulses',
  'Oils',
  'Snacks',
  'Biscuits',
  'Chocolates',
  'Beverages',
  'Dairy Products',
  'Personal Care',
  'Household Items',
  'Vegetables',
  'Other Essentials',
];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    nameTe: { type: String, trim: true, default: '' },
    category: { type: String, required: true, enum: CATEGORIES },
    price: { type: Number, required: true, min: 0 },
    unit: { type: String, default: '1 kg', trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    description: { type: String, default: '', trim: true },
    imageUrl: { type: String, default: '' },
    isVisibleOnline: { type: Boolean, default: false },
    isEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
module.exports.CATEGORIES = CATEGORIES;
