const express = require('express');
const Product = require('../models/Product');
const InventoryTransaction = require('../models/InventoryTransaction');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadToCloudinary } = require('../middleware/upload');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name, nameTe, category, price, unit, stock, lowStockThreshold, description, isVisibleOnline, isEnabled, imageUrl } =
      req.body;

    if (!name || !category || price === undefined) {
      return res.status(400).json({ error: 'Name, category, and price are required' });
    }

    const numericStock = Math.max(0, Number(stock || 0));
    const finalImageUrl = req.file ? await uploadToCloudinary(req.file) : imageUrl || '';

    const product = await Product.create({
      name: name.trim(),
      nameTe: nameTe ? nameTe.trim() : '',
      category,
      price: Number(price),
      unit: unit ? unit.trim() : '1 kg',
      stock: numericStock,
      lowStockThreshold: Number(lowStockThreshold ?? 5),
      description: description ? description.trim() : '',
      imageUrl: finalImageUrl,
      isVisibleOnline: isVisibleOnline === 'true' || isVisibleOnline === true,
      isEnabled: isEnabled === undefined ? true : isEnabled === 'true' || isEnabled === true,
    });

    if (numericStock > 0) {
      await InventoryTransaction.create({
        product: product._id,
        productName: product.name,
        type: 'IN',
        quantity: numericStock,
        previousStock: 0,
        newStock: numericStock,
        reason: 'Initial stock on product creation',
      });
    }

    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to create product' });
  }
});

router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const prevStock = product.stock;
    const fields = ['name', 'nameTe', 'category', 'unit', 'description'];
    for (const f of fields) {
      if (req.body[f] !== undefined) product[f] = String(req.body[f]).trim();
    }
    if (req.body.price !== undefined) product.price = Number(req.body.price);
    if (req.body.lowStockThreshold !== undefined) {
      product.lowStockThreshold = Number(req.body.lowStockThreshold);
    }
    if (req.body.isVisibleOnline !== undefined) {
      product.isVisibleOnline = req.body.isVisibleOnline === 'true' || req.body.isVisibleOnline === true;
    }
    if (req.body.isEnabled !== undefined) {
      product.isEnabled = req.body.isEnabled === 'true' || req.body.isEnabled === true;
    }
    if (req.file) {
      product.imageUrl = await uploadToCloudinary(req.file);
    } else if (req.body.deleteImage === 'true') {
      product.imageUrl = '';
    } else if (req.body.imageUrl !== undefined) {
      product.imageUrl = req.body.imageUrl;
    }

    if (req.body.stock !== undefined) {
      const newStock = Math.max(0, Number(req.body.stock));
      if (newStock !== prevStock) {
        await InventoryTransaction.create({
          product: product._id,
          productName: product.name,
          type: newStock > prevStock ? 'IN' : 'OUT',
          quantity: Math.abs(newStock - prevStock),
          previousStock: prevStock,
          newStock,
          reason: 'Edited via Product Management',
        });
        product.stock = newStock;
      }
    }

    await product.save();
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update product' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
