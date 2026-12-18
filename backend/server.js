require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB } = require('./config/db');
const { seedInitialData } = require('./utils/seed');

const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const aiRoutes = require('./routes/ai');
const adminProductsRoutes = require('./routes/adminProducts');
const adminOrdersRoutes = require('./routes/adminOrders');
const adminInventoryRoutes = require('./routes/adminInventory');
const adminSalesRoutes = require('./routes/adminSales');
const adminToolsRoutes = require('./routes/adminTools');
const adminSettingsRoutes = require('./routes/adminSettings');

const app = express();

const allowedOrigins = [
  'http://localhost:5173',
  ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',').map((u) => u.trim()) : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', shop: 'SRI RAMA KIRANA SHOP' });
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/public', aiRoutes);
app.use('/api/admin/products', adminProductsRoutes);
app.use('/api/admin/orders', adminOrdersRoutes);
app.use('/api/admin/inventory', adminInventoryRoutes);
app.use('/api/admin/sales', adminSalesRoutes);
app.use('/api/admin/tools', adminToolsRoutes);
app.use('/api/admin/settings', adminSettingsRoutes);

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  await seedInitialData();
  const server = app.listen(PORT, () => {
    console.log(`SRI RAMA KIRANA SHOP Backend running on http://localhost:${PORT}`);
  });
  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
