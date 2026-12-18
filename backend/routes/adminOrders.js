const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const InventoryTransaction = require('../models/InventoryTransaction');
const Sale = require('../models/Sale');
const Admin = require('../models/Admin');
const authMiddleware = require('../middleware/auth');
const { sendWhatsAppStatusUpdate } = require('../utils/whatsapp');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'All' ? { status } : {};
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    order.status = status;

    // Deduct stock and record Sale ONLY once when order is Completed
    if (status === 'Completed' && !order.stockDeducted) {
      for (const item of order.items) {
        const product = await Product.findById(item.product);
        if (product) {
          const prevStock = product.stock;
          const newStock = Math.max(0, prevStock - item.quantity);
          product.stock = newStock;
          await product.save();

          await InventoryTransaction.create({
            product: product._id,
            productName: product.name,
            type: 'OUT',
            quantity: item.quantity,
            previousStock: prevStock,
            newStock,
            reason: `Order ${order.orderNumber} completed`,
            referenceOrder: order._id,
          });
        }
      }

      await Sale.create({
        source: 'ONLINE_ORDER',
        order: order._id,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        items: order.items.map((i) => ({
          product: i.product,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
        })),
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
      });

      order.stockDeducted = true;
    }

    await order.save();

    let whatsappResult = null;
    const admin = await Admin.findById(req.admin.id);
    if (admin?.whatsappEnabled) {
      whatsappResult = await sendWhatsAppStatusUpdate({
        phone: order.customerPhone,
        customerName: order.customerName,
        orderNumber: order.orderNumber,
        status: order.status,
      });
    }

    res.json({ order, whatsappResult });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update order status' });
  }
});

module.exports = router;
