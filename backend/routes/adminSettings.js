const express = require('express');
const ShopSettings = require('../models/ShopSettings');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadToCloudinary } = require('../middleware/upload');

const router = express.Router();
router.use(authMiddleware);

router.get('/shop', async (req, res) => {
  try {
    let settings = await ShopSettings.findOne();
    if (!settings) {
      settings = await ShopSettings.create({});
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load shop settings' });
  }
});

router.put('/shop', upload.single('logo'), async (req, res) => {
  try {
    let settings = await ShopSettings.findOne();
    if (!settings) {
      settings = new ShopSettings();
    }

    const fields = [
      'shopName',
      'ownerName',
      'phone',
      'whatsappNumber',
      'address',
      'googleMapsUrl',
      'openingHours',
      'closingHours',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        settings[f] = String(req.body[f]).trim();
      }
    }

    if (req.file) {
      settings.logoUrl = await uploadToCloudinary(req.file);
    } else if (req.body.deleteLogo === 'true') {
      settings.logoUrl = '';
    }

    await settings.save();
    res.json(settings);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update shop settings' });
  }
});

module.exports = router;
