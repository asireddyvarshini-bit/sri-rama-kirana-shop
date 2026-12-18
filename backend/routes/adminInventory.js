const express = require('express');
const Product = require('../models/Product');
const InventoryTransaction = require('../models/InventoryTransaction');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

router.get('/transactions', async (req, res) => {
  try {
    const { productId } = req.query;
    const filter = productId ? { product: productId } : {};
    const transactions = await InventoryTransaction.find(filter)
      .sort({ createdAt: -1 })
      .limit(200);
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch inventory history' });
  }
});

router.post('/adjust', async (req, res) => {
  try {
    const { productId, type, quantity, reason } = req.body;
    const qty = Number(quantity);

    if (!productId || !['IN', 'OUT'].includes(type) || !Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Valid productId, type (IN/OUT), and positive quantity are required' });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const previousStock = product.stock;
    const newStock = type === 'IN' ? previousStock + qty : Math.max(0, previousStock - qty);
    product.stock = newStock;
    await product.save();

    const tx = await InventoryTransaction.create({
      product: product._id,
      productName: product.name,
      type,
      quantity: qty,
      previousStock,
      newStock,
      reason: reason ? String(reason).trim() : `Manual Stock ${type}`,
    });

    res.status(201).json({ product, transaction: tx });
  } catch (err) {
    res.status(500).json({ error: 'Failed to adjust inventory' });
  }
});

module.exports = router;
