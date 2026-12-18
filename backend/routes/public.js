const express = require('express');
const QRCode = require('qrcode');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ShopSettings = require('../models/ShopSettings');

const router = express.Router();

router.get('/shop-info', async (req, res) => {
  try {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const qrDataUrl = await QRCode.toDataURL(frontendUrl, {
      width: 260,
      margin: 2,
      color: { dark: '#15803d', light: '#ffffff' },
    });
    const settings = (await ShopSettings.findOne()) || {};
    res.json({
      name: settings.shopName || 'SRI RAMA KIRANA SHOP',
      ownerName: settings.ownerName || 'Shop Owner',
      phone: settings.phone || process.env.SHOP_PHONE || '+91 98765 43210',
      whatsappNumber: settings.whatsappNumber || '',
      address: settings.address || process.env.SHOP_ADDRESS || 'Main Road, Near Ramalayam Temple',
      googleMapsUrl: settings.googleMapsUrl || '',
      openingHours: settings.openingHours || '07:00 AM',
      closingHours: settings.closingHours || '09:30 PM',
      logoUrl: settings.logoUrl || '',
      storeUrl: frontendUrl,
      qrDataUrl,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load shop info' });
  }
});

// Privacy: ONLY return products explicitly marked visible online AND enabled
router.get('/products', async (req, res) => {
  try {
    const { category, search } = req.query;
    const filter = { isVisibleOnline: true, isEnabled: true };

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { nameTe: regex }, { category: regex }];
    }

    const products = await Product.find(filter)
      .select('name nameTe category price unit stock description imageUrl')
      .sort({ category: 1, name: 1 });

    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

router.post('/orders', async (req, res) => {
  try {
    const { customerName, customerPhone, items, paymentMethod, notes } = req.body;

    if (!customerName || !customerName.trim()) {
      return res.status(400).json({ error: 'Customer name is required' });
    }
    if (!customerPhone || !/^\d{10}$/.test(String(customerPhone).replace(/\D/g, '').slice(-10))) {
      return res.status(400).json({ error: 'Valid 10-digit mobile number is required' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart cannot be empty' });
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const qty = Number(item.quantity);
      if (!item.productId || !Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ error: 'Invalid item quantity' });
      }
      const product = await Product.findOne({
        _id: item.productId,
        isVisibleOnline: true,
        isEnabled: true,
      });
      if (!product) {
        return res.status(404).json({ error: 'One or more products are no longer available' });
      }
      if (product.stock < qty) {
        return res.status(400).json({
          error: `Insufficient stock for ${product.name} (Available: ${product.stock})`,
        });
      }
      const lineTotal = product.price * qty;
      totalAmount += lineTotal;
      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: qty,
        unit: product.unit,
      });
    }

    const orderNumber = `SRK-${Date.now().toString().slice(-6)}`;
    const order = await Order.create({
      orderNumber,
      customerName: customerName.trim(),
      customerPhone: String(customerPhone).trim(),
      items: orderItems,
      totalAmount,
      paymentMethod: paymentMethod === 'PhonePe QR' ? 'PhonePe QR' : 'Cash',
      notes: notes ? String(notes).trim() : '',
    });

    res.status(201).json({
      order,
      message: 'Your order has been placed successfully. Please visit the shop for payment and collection.',
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to place order' });
  }
});

module.exports = router;
