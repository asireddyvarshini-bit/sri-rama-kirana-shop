const mongoose = require('mongoose');

const shopSettingsSchema = new mongoose.Schema(
  {
    shopName: { type: String, default: 'SRI RAMA KIRANA SHOP', trim: true },
    ownerName: { type: String, default: 'Shop Owner', trim: true },
    phone: { type: String, default: '+91 98765 43210', trim: true },
    whatsappNumber: { type: String, default: '', trim: true },
    address: { type: String, default: 'Main Road, Near Ramalayam Temple', trim: true },
    googleMapsUrl: { type: String, default: '', trim: true },
    openingHours: { type: String, default: '07:00 AM', trim: true },
    closingHours: { type: String, default: '09:30 PM', trim: true },
    logoUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ShopSettings', shopSettingsSchema);
