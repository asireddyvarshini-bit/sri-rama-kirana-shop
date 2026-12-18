const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const authMiddleware = require('../middleware/auth');
const { isWhatsAppConfigured } = require('../utils/whatsapp');

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const admin = await Admin.findOne({ username: username.trim() });
    if (!admin) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { id: admin._id, username: admin.username },
      process.env.JWT_SECRET || 'sri_rama_kirana_secret',
      { expiresIn: '7d' }
    );

    res.json({
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        name: admin.name,
        whatsappEnabled: admin.whatsappEnabled,
        whatsappConfigured: isWhatsAppConfigured(),
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id).select('-passwordHash');
    if (!admin) return res.status(404).json({ error: 'Admin not found' });
    res.json({
      id: admin._id,
      username: admin.username,
      name: admin.name,
      whatsappEnabled: admin.whatsappEnabled,
      whatsappConfigured: isWhatsAppConfigured(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.put('/settings', authMiddleware, async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id);
    if (!admin) return res.status(404).json({ error: 'Admin not found' });

    if (typeof req.body.whatsappEnabled === 'boolean') {
      admin.whatsappEnabled = req.body.whatsappEnabled;
    }
    if (req.body.newPassword) {
      if (req.body.newPassword.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      }
      admin.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    }

    await admin.save();
    res.json({
      whatsappEnabled: admin.whatsappEnabled,
      whatsappConfigured: isWhatsAppConfigured(),
      message: 'Settings updated',
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

module.exports = router;
