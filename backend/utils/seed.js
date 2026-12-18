const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const Product = require('../models/Product');
const ShopSettings = require('../models/ShopSettings');

async function seedInitialData() {
  const settingsCount = await ShopSettings.countDocuments();
  if (settingsCount === 0) {
    await ShopSettings.create({
      shopName: 'SRI RAMA KIRANA SHOP',
      ownerName: 'Shop Owner',
      phone: process.env.SHOP_PHONE || '+91 98765 43210',
      whatsappNumber: process.env.SHOP_PHONE || '+91 98765 43210',
      address: process.env.SHOP_ADDRESS || 'Main Road, Near Ramalayam Temple',
      googleMapsUrl: '',
      openingHours: '07:00 AM',
      closingHours: '09:30 PM',
      logoUrl: '',
    });
  }
  const adminCount = await Admin.countDocuments();
  if (adminCount === 0) {
    const username = process.env.DEFAULT_ADMIN_USERNAME || 'owner';
    const password = process.env.DEFAULT_ADMIN_PASSWORD || 'kirana123';
    const passwordHash = await bcrypt.hash(password, 10);
    await Admin.create({
      username,
      passwordHash,
      name: 'Sri Rama Kirana Owner',
      whatsappEnabled: false,
    });
    console.log(`Default owner account created (username: ${username})`);
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    await Product.insertMany([
      {
        name: 'Sona Masoori Rice',
        nameTe: 'సోనా మసూరి బియ్యం',
        category: 'Rice & Grains',
        price: 62,
        unit: '1 kg',
        stock: 50,
        lowStockThreshold: 10,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Toor Dal (Kandi Pappu)',
        nameTe: 'కంది పప్పు',
        category: 'Dal & Pulses',
        price: 145,
        unit: '1 kg',
        stock: 30,
        lowStockThreshold: 5,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Freedom Sunflower Oil',
        nameTe: 'సన్‌ఫ్లవర్ ఆయిల్',
        category: 'Oils',
        price: 135,
        unit: '1 L',
        stock: 25,
        lowStockThreshold: 5,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Parle-G Gold Biscuits',
        nameTe: 'పార్లే-జీ బిస్కెట్లు',
        category: 'Biscuits',
        price: 10,
        unit: '1 pack',
        stock: 60,
        lowStockThreshold: 10,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Dairy Milk Chocolate',
        nameTe: 'డైరీ మిల్క్ చాక్లెట్',
        category: 'Chocolates',
        price: 20,
        unit: '1 bar',
        stock: 40,
        lowStockThreshold: 8,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Tata Tea Gold',
        nameTe: 'టాటా టీ గోల్డ్',
        category: 'Beverages',
        price: 150,
        unit: '250 g',
        stock: 20,
        lowStockThreshold: 5,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Fresh Milk Packet',
        nameTe: 'పాలు ప్యాకెట్',
        category: 'Dairy Products',
        price: 30,
        unit: '500 ml',
        stock: 25,
        lowStockThreshold: 5,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Santoor Soap',
        nameTe: 'సంతూర్ సబ్బు',
        category: 'Personal Care',
        price: 36,
        unit: '100 g',
        stock: 35,
        lowStockThreshold: 8,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Surf Excel Quick Wash',
        nameTe: 'సర్ఫ్ ఎక్సెల్',
        category: 'Household Items',
        price: 65,
        unit: '500 g',
        stock: 18,
        lowStockThreshold: 5,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Fresh Tomatoes',
        nameTe: 'టమాటాలు',
        category: 'Vegetables',
        price: 40,
        unit: '1 kg',
        stock: 20,
        lowStockThreshold: 5,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Lays Classic Salted',
        nameTe: 'లేస్ చిప్స్',
        category: 'Snacks',
        price: 20,
        unit: '1 pack',
        stock: 45,
        lowStockThreshold: 10,
        isVisibleOnline: true,
        isEnabled: true,
      },
      {
        name: 'Wholesale Sugar Sack (Private)',
        nameTe: 'చక్కెర బస్తా',
        category: 'Other Essentials',
        price: 1950,
        unit: '50 kg',
        stock: 4,
        lowStockThreshold: 2,
        isVisibleOnline: false,
        isEnabled: true,
      },
    ]);
    console.log('Initial kirana products seeded (11 online, 1 private)');
  }
}

module.exports = { seedInitialData };
