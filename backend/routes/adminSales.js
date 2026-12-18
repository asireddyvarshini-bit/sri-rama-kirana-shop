const express = require('express');
const Sale = require('../models/Sale');
const Order = require('../models/Order');
const Product = require('../models/Product');
const InventoryTransaction = require('../models/InventoryTransaction');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

router.get('/dashboard', async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      allSales,
      todaySalesDocs,
      totalOrders,
      pendingOrders,
      completedOrders,
      products,
    ] = await Promise.all([
      Sale.find().select('totalAmount createdAt source'),
      Sale.find({ createdAt: { $gte: startOfToday } }).select('totalAmount'),
      Order.countDocuments(),
      Order.countDocuments({ status: { $in: ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup'] } }),
      Order.countDocuments({ status: 'Completed' }),
      Product.find().select('name stock lowStockThreshold'),
    ]);

    const totalSales = allSales.reduce((sum, s) => sum + s.totalAmount, 0);
    const todaySales = todaySalesDocs.reduce((sum, s) => sum + s.totalAmount, 0);
    const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);

    // 7-day sales chart data
    const chartMap = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      chartMap[key] = { date: key, label: d.toLocaleDateString('en-IN', { weekday: 'short' }), amount: 0 };
    }
    for (const s of allSales) {
      const key = new Date(s.createdAt).toISOString().slice(0, 10);
      if (chartMap[key]) {
        chartMap[key].amount += s.totalAmount;
      }
    }

    res.json({
      totalSales,
      todaySales,
      totalOrders,
      pendingOrders,
      completedOrders,
      totalProducts: products.length,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      dailyChart: Object.values(chartMap),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load dashboard stats' });
  }
});

router.post('/counter', async (req, res) => {
  try {
    const { customerName, paymentMethod, items, totalAmount, notes } = req.body;
    const parsedItems = Array.isArray(items) ? items : [];
    let computedTotal = Number(totalAmount || 0);

    const saleItems = [];
    if (parsedItems.length > 0) {
      computedTotal = 0;
      for (const item of parsedItems) {
        const qty = Number(item.quantity || 1);
        const product = item.productId ? await Product.findById(item.productId) : null;
        if (product) {
          const prevStock = product.stock;
          const newStock = Math.max(0, prevStock - qty);
          product.stock = newStock;
          await product.save();
          await InventoryTransaction.create({
            product: product._id,
            productName: product.name,
            type: 'OUT',
            quantity: qty,
            previousStock: prevStock,
            newStock,
            reason: 'Offline Counter Sale',
          });
          const linePrice = product.price;
          computedTotal += linePrice * qty;
          saleItems.push({ product: product._id, name: product.name, price: linePrice, quantity: qty });
        } else if (item.name && item.price !== undefined) {
          const linePrice = Number(item.price);
          computedTotal += linePrice * qty;
          saleItems.push({ name: item.name, price: linePrice, quantity: qty });
        }
      }
    }

    if (computedTotal <= 0) {
      return res.status(400).json({ error: 'Sale amount must be greater than 0' });
    }

    const sale = await Sale.create({
      source: 'COUNTER',
      customerName: customerName ? String(customerName).trim() : 'Walk-in Customer',
      items: saleItems,
      totalAmount: computedTotal,
      paymentMethod: paymentMethod === 'PhonePe QR' ? 'PhonePe QR' : 'Cash',
      notes: notes ? String(notes).trim() : '',
    });

    res.status(201).json(sale);
  } catch (err) {
    res.status(500).json({ error: 'Failed to record counter sale' });
  }
});

router.get('/reports', async (req, res) => {
  try {
    const { period = 'daily' } = req.query;
    const now = new Date();
    const start = new Date();

    if (period === 'daily') {
      start.setHours(0, 0, 0, 0);
    } else if (period === 'weekly') {
      start.setDate(now.getDate() - 7);
      start.setHours(0, 0, 0, 0);
    } else if (period === 'monthly') {
      start.setDate(now.getDate() - 30);
      start.setHours(0, 0, 0, 0);
    } else {
      start.setTime(0);
    }

    const sales = await Sale.find({ createdAt: { $gte: start } }).sort({ createdAt: -1 });
    const completedOrdersCount = await Order.countDocuments({
      status: 'Completed',
      createdAt: { $gte: start },
    });

    const totalRevenue = sales.reduce((sum, s) => sum + s.totalAmount, 0);
    const onlineRevenue = sales
      .filter((s) => s.source === 'ONLINE_ORDER')
      .reduce((sum, s) => sum + s.totalAmount, 0);
    const counterRevenue = sales
      .filter((s) => s.source === 'COUNTER')
      .reduce((sum, s) => sum + s.totalAmount, 0);

    const productMap = {};
    for (const s of sales) {
      for (const item of s.items) {
        if (!productMap[item.name]) {
          productMap[item.name] = { name: item.name, quantity: 0, revenue: 0 };
        }
        productMap[item.name].quantity += item.quantity;
        productMap[item.name].revenue += item.price * item.quantity;
      }
    }

    res.json({
      period,
      totalRevenue,
      onlineRevenue,
      counterRevenue,
      totalSalesCount: sales.length,
      completedOrdersCount,
      productWise: Object.values(productMap).sort((a, b) => b.revenue - a.revenue),
      sales,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate sales report' });
  }
});

module.exports = router;
