import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Boxes,
  IndianRupee,
  NotebookPen,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Download,
  AlertTriangle,
  Store,
  Calculator as CalcIcon,
  Check,
  X,
} from 'lucide-react';
import { apiRequest, clearToken, getToken } from '../utils/api';
import { CATEGORIES } from '../i18n/translations';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'sales', label: 'Counter & Reports', icon: IndianRupee },
  { id: 'tools', label: 'Notebook & Calc', icon: NotebookPen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function OwnerDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [admin, setAdmin] = useState(null);
  const [toast, setToast] = useState('');

  // Data states
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState('All');
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [report, setReport] = useState(null);
  const [reportPeriod, setReportPeriod] = useState('daily');
  const [notes, setNotes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [customers, setCustomers] = useState([]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    if (!getToken()) {
      navigate('/owner/login');
      return;
    }
    apiRequest('/api/auth/me')
      .then(setAdmin)
      .catch(() => {
        clearToken();
        navigate('/owner/login');
      });
  }, [navigate]);

  const loadDashboard = () => apiRequest('/api/admin/sales/dashboard').then(setDashboard).catch(() => {});
  const loadOrders = () =>
    apiRequest(`/api/admin/orders?status=${encodeURIComponent(orderFilter)}`).then(setOrders).catch(() => {});
  const loadProducts = () => apiRequest('/api/admin/products').then(setProducts).catch(() => {});
  const loadTransactions = () => apiRequest('/api/admin/inventory/transactions').then(setTransactions).catch(() => {});
  const loadReport = (p = reportPeriod) =>
    apiRequest(`/api/admin/sales/reports?period=${p}`).then(setReport).catch(() => {});
  const loadTools = () => {
    apiRequest('/api/admin/tools/notes').then(setNotes).catch(() => {});
    apiRequest('/api/admin/tools/expenses').then(setExpenses).catch(() => {});
    apiRequest('/api/admin/tools/customers').then(setCustomers).catch(() => {});
  };

  useEffect(() => {
    if (!admin) return;
    loadDashboard();
    loadProducts();
  }, [admin]);

  useEffect(() => {
    if (!admin) return;
    if (activeTab === 'overview') loadDashboard();
    if (activeTab === 'orders') loadOrders();
    if (activeTab === 'products') loadProducts();
    if (activeTab === 'inventory') {
      loadProducts();
      loadTransactions();
    }
    if (activeTab === 'sales') loadReport(reportPeriod);
    if (activeTab === 'tools') loadTools();
  }, [activeTab, orderFilter, reportPeriod, admin]);

  const handleLogout = () => {
    clearToken();
    navigate('/owner/login');
  };

  if (!admin) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading dashboard...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-green-700 text-white px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Store className="w-6 h-6" />
            <div>
              <h1 className="font-bold text-lg leading-tight">SRI RAMA KIRANA SHOP</h1>
              <p className="text-xs text-green-100">Owner Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-xs sm:text-sm bg-green-800 hover:bg-green-900 px-3 py-1.5 rounded-lg">
              View Store
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs sm:text-sm bg-white text-green-800 px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      {/* Navigation Tabs */}
      <nav className="bg-white border-b border-gray-200 px-4 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer transition ${
                  activeTab === tab.id
                    ? 'border-green-700 text-green-700'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {activeTab === 'overview' && <OverviewTab dashboard={dashboard} />}
        {activeTab === 'orders' && (
          <OrdersTab
            orders={orders}
            orderFilter={orderFilter}
            setOrderFilter={setOrderFilter}
            onStatusChange={async (id, status) => {
              const res = await apiRequest(`/api/admin/orders/${id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status }),
              });
              loadOrders();
              loadDashboard();
              if (res.whatsappResult && !res.whatsappResult.configured) {
                showToast(`Order marked ${status}. (WhatsApp API not configured in .env)`);
              } else {
                showToast(`Order marked ${status}`);
              }
            }}
          />
        )}
        {activeTab === 'products' && (
          <ProductsTab products={products} onRefresh={() => { loadProducts(); loadDashboard(); }} showToast={showToast} />
        )}
        {activeTab === 'inventory' && (
          <InventoryTab
            products={products}
            transactions={transactions}
            onRefresh={() => { loadProducts(); loadTransactions(); loadDashboard(); }}
            showToast={showToast}
          />
        )}
        {activeTab === 'sales' && (
          <SalesTab
            products={products}
            report={report}
            reportPeriod={reportPeriod}
            setReportPeriod={setReportPeriod}
            onRefresh={() => { loadReport(reportPeriod); loadDashboard(); loadProducts(); }}
            showToast={showToast}
          />
        )}
        {activeTab === 'tools' && (
          <ToolsTab
            notes={notes}
            expenses={expenses}
            customers={customers}
            onRefresh={loadTools}
            showToast={showToast}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsTab admin={admin} setAdmin={setAdmin} showToast={showToast} />
        )}
      </main>
    </div>
  );
}

function OverviewTab({ dashboard }) {
  if (!dashboard) return <p className="text-gray-500">Loading stats...</p>;
  const cards = [
    { label: "Today's Sales", value: `₹${dashboard.todaySales}`, color: 'text-green-700' },
    { label: 'Total Sales', value: `₹${dashboard.totalSales}`, color: 'text-gray-900' },
    { label: 'Total Orders', value: dashboard.totalOrders, color: 'text-gray-900' },
    { label: 'Pending Orders', value: dashboard.pendingOrders, color: 'text-amber-600' },
    { label: 'Completed Orders', value: dashboard.completedOrders, color: 'text-green-700' },
    { label: 'Low-Stock Products', value: dashboard.lowStockCount, color: 'text-red-600' },
    { label: 'Total Products', value: dashboard.totalProducts, color: 'text-gray-900' },
  ];
  const maxChart = Math.max(1, ...dashboard.dailyChart.map((d) => d.amount));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 font-medium">{c.label}</p>
            <p className={`text-2xl font-extrabold mt-1 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-4">Last 7 Days Sales</h3>
          <div className="flex items-end gap-3 h-44 pt-4">
            {dashboard.dailyChart.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[11px] text-gray-600 font-medium">₹{d.amount}</span>
                <div className="w-full bg-gray-100 rounded-t-lg h-28 flex items-end">
                  <div
                    className="w-full bg-green-600 rounded-t-lg transition-all"
                    style={{ height: `${Math.round((d.amount / maxChart) * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-gray-500">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Low-Stock Alerts
          </h3>
          {dashboard.lowStockProducts.length === 0 ? (
            <p className="text-sm text-gray-500">All products have healthy stock levels.</p>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {dashboard.lowStockProducts.map((p) => (
                <div key={p._id} className="flex justify-between items-center p-2.5 bg-red-50 rounded-xl text-sm">
                  <span className="font-medium text-gray-900">{p.name}</span>
                  <span className="font-bold text-red-700">Stock: {p.stock}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function OrdersTab({ orders, orderFilter, setOrderFilter, onStatusChange }) {
  const statuses = ['All', 'Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Completed', 'Rejected'];
  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setOrderFilter(s)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap cursor-pointer ${
              orderFilter === s ? 'bg-green-700 text-white' : 'bg-white border border-gray-200 text-gray-700'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center text-gray-500">
          No orders found.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order._id} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <span className="font-bold text-gray-900">{order.orderNumber}</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="font-medium text-gray-800">{order.customerName}</span>
                  <span className="ml-2 text-sm text-gray-500">({order.customerPhone})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 font-semibold">
                    {order.paymentMethod}
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-green-100 text-green-800 font-bold">
                    {order.status}
                  </span>
                </div>
              </div>

              <div className="text-sm text-gray-600 mb-3 space-y-1">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{item.name} × {item.quantity}</span>
                    <span>₹{item.price * item.quantity}</span>
                  </div>
                ))}
                <div className="flex justify-between font-bold text-gray-900 pt-1 border-t border-gray-100">
                  <span>Total</span>
                  <span>₹{order.totalAmount}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {['Accepted', 'Preparing', 'Ready for Pickup', 'Completed', 'Rejected'].map((next) => (
                  <button
                    key={next}
                    disabled={order.status === next}
                    onClick={() => onStatusChange(order._id, next)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                      next === 'Rejected'
                        ? 'bg-red-50 text-red-700 hover:bg-red-100'
                        : next === 'Completed'
                        ? 'bg-green-700 text-white hover:bg-green-800'
                        : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                    }`}
                  >
                    {next}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductsTab({ products, onRefresh, showToast }) {
  const emptyForm = {
    name: '', nameTe: '', category: 'Rice & Grains', price: '', unit: '1 kg',
    stock: '0', lowStockThreshold: '5', description: '', isVisibleOnline: true, isEnabled: true,
  };
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [deleteImage, setDeleteImage] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setImageFile(file || null);
    setDeleteImage(false);
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
    if (imageFile) fd.append('image', imageFile);
    if (deleteImage) fd.append('deleteImage', 'true');

    if (editingId) {
      await apiRequest(`/api/admin/products/${editingId}`, { method: 'PUT', body: fd });
      showToast('Product updated');
    } else {
      await apiRequest('/api/admin/products', { method: 'POST', body: fd });
      showToast('Product added');
    }
    setForm(emptyForm);
    setEditingId(null);
    setExistingImageUrl('');
    setImageFile(null);
    setPreviewUrl('');
    setDeleteImage(false);
    onRefresh();
  };

  const activePreview = previewUrl || (!deleteImage ? existingImageUrl : '');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3 h-fit">
        <h3 className="font-bold text-gray-900">{editingId ? 'Edit Product' : 'Add New Product'}</h3>
        <input
          type="text" required placeholder="Product Name (English)"
          value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
        />
        <input
          type="text" placeholder="Product Name (Telugu - Optional)"
          value={form.nameTe} onChange={(e) => setForm({ ...form, nameTe: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
        />
        <select
          value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
        >
          {CATEGORIES.filter((c) => c !== 'All').map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number" required min="0" placeholder="Price (₹)"
            value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
          <input
            type="text" placeholder="Unit (e.g. 1 kg)"
            value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number" required min="0" placeholder="Stock"
            value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
          <input
            type="number" min="0" placeholder="Low Stock Alert"
            value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
        </div>
        <textarea
          placeholder="Product details / description (Optional)"
          value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" rows={2}
        />
        <div>
          <label className="block text-xs text-gray-500 mb-1">Product Image (Upload / Replace)</label>
          <input type="file" accept="image/*" onChange={handleFileChange} className="text-xs w-full" />
          {activePreview && (
            <div className="mt-2 flex items-center gap-3">
              <img src={activePreview} alt="Preview" className="w-16 h-16 object-cover rounded-xl border border-gray-200" />
              <button
                type="button"
                onClick={() => { setImageFile(null); setPreviewUrl(''); setDeleteImage(true); }}
                className="text-xs text-red-600 hover:underline cursor-pointer"
              >
                Delete Image
              </button>
            </div>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox" checked={form.isVisibleOnline}
            onChange={(e) => setForm({ ...form, isVisibleOnline: e.target.checked })}
          />
          <span>Show in Customer Online Catalog</span>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox" checked={form.isEnabled}
            onChange={(e) => setForm({ ...form, isEnabled: e.target.checked })}
          />
          <span>Product Enabled</span>
        </label>
        <div className="flex gap-2">
          <button type="submit" className="flex-1 py-2.5 bg-green-700 text-white font-semibold rounded-xl text-sm cursor-pointer">
            {editingId ? 'Update Product' : 'Add Product'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => { setEditingId(null); setForm(emptyForm); }}
              className="px-3 py-2.5 bg-gray-100 rounded-xl text-sm cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <h3 className="font-bold text-gray-900 mb-3">All Products ({products.length})</h3>
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-gray-200 text-gray-500">
              <th className="py-2">Name</th>
              <th className="py-2">Price</th>
              <th className="py-2">Stock</th>
              <th className="py-2">Online</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} className="border-b border-gray-100">
                <td className="py-2.5 font-medium">
                  {p.name}
                  <span className="block text-xs text-gray-400">{p.category} • {p.unit}</span>
                </td>
                <td className="py-2.5">₹{p.price}</td>
                <td className="py-2.5">{p.stock}</td>
                <td className="py-2.5">
                  <button
                    onClick={async () => {
                      await apiRequest(`/api/admin/products/${p._id}`, {
                        method: 'PUT',
                        body: JSON.stringify({ isVisibleOnline: !p.isVisibleOnline }),
                      });
                      onRefresh();
                    }}
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold cursor-pointer ${
                      p.isVisibleOnline ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {p.isVisibleOnline ? 'Visible' : 'Private'}
                  </button>
                </td>
                <td className="py-2.5 flex gap-2">
                  <button
                    onClick={() => {
                      setEditingId(p._id);
                      setExistingImageUrl(p.imageUrl || '');
                      setPreviewUrl('');
                      setImageFile(null);
                      setDeleteImage(false);
                      setForm({
                        name: p.name, nameTe: p.nameTe || '', category: p.category,
                        price: String(p.price), unit: p.unit, stock: String(p.stock),
                        lowStockThreshold: String(p.lowStockThreshold),
                        description: p.description || '',
                        isVisibleOnline: p.isVisibleOnline, isEnabled: p.isEnabled,
                      });
                    }}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={async () => {
                      await apiRequest(`/api/admin/products/${p._id}`, { method: 'DELETE' });
                      showToast('Product deleted');
                      onRefresh();
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InventoryTab({ products, transactions, onRefresh, showToast }) {
  const [productId, setProductId] = useState('');
  const [type, setType] = useState('IN');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');

  const handleAdjust = async (e) => {
    e.preventDefault();
    await apiRequest('/api/admin/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify({ productId, type, quantity: Number(quantity), reason }),
    });
    showToast('Stock updated');
    setQuantity('');
    setReason('');
    onRefresh();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form onSubmit={handleAdjust} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3 h-fit">
        <h3 className="font-bold text-gray-900">Stock In / Stock Out</h3>
        <select
          required value={productId} onChange={(e) => setProductId(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
        >
          <option value="">Select Product</option>
          {products.map((p) => (
            <option key={p._id} value={p._id}>{p.name} (Stock: {p.stock})</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setType('IN')} className={`py-2 rounded-xl text-sm font-semibold border cursor-pointer ${type === 'IN' ? 'bg-green-50 border-green-700 text-green-800' : 'border-gray-200'}`}>
            Stock IN (+)
          </button>
          <button type="button" onClick={() => setType('OUT')} className={`py-2 rounded-xl text-sm font-semibold border cursor-pointer ${type === 'OUT' ? 'bg-red-50 border-red-700 text-red-800' : 'border-gray-200'}`}>
            Stock OUT (-)
          </button>
        </div>
        <input
          type="number" required min="1" placeholder="Quantity"
          value={quantity} onChange={(e) => setQuantity(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
        />
        <input
          type="text" placeholder="Reason (e.g. Wholesale purchase)"
          value={reason} onChange={(e) => setReason(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
        />
        <button type="submit" className="w-full py-2.5 bg-green-700 text-white font-semibold rounded-xl text-sm cursor-pointer">
          Update Stock
        </button>
      </form>

      <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <h3 className="font-bold text-gray-900 mb-3">Stock History</h3>
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-gray-200 text-gray-500">
              <th className="py-2">Product</th>
              <th className="py-2">Type</th>
              <th className="py-2">Qty</th>
              <th className="py-2">Stock</th>
              <th className="py-2">Reason</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t._id} className="border-b border-gray-100">
                <td className="py-2 font-medium">{t.productName}</td>
                <td className="py-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${t.type === 'IN' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {t.type}
                  </span>
                </td>
                <td className="py-2">{t.quantity}</td>
                <td className="py-2">{t.previousStock} → {t.newStock}</td>
                <td className="py-2 text-gray-500">{t.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SalesTab({ products, report, reportPeriod, setReportPeriod, onRefresh, showToast }) {
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [totalAmount, setTotalAmount] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [qty, setQty] = useState('1');

  const handleCounterSale = async (e) => {
    e.preventDefault();
    const payload = { customerName, paymentMethod };
    if (selectedProductId) {
      payload.items = [{ productId: selectedProductId, quantity: Number(qty || 1) }];
    } else {
      payload.totalAmount = Number(totalAmount);
    }
    await apiRequest('/api/admin/sales/counter', { method: 'POST', body: JSON.stringify(payload) });
    showToast('Counter sale recorded');
    setTotalAmount('');
    setSelectedProductId('');
    onRefresh();
  };

  const exportCsv = () => {
    if (!report) return;
    const rows = [
      ['Date', 'Source', 'Customer', 'Payment', 'Amount'],
      ...report.sales.map((s) => [
        new Date(s.createdAt).toLocaleString(),
        s.source,
        s.customerName,
        s.paymentMethod,
        s.totalAmount,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sri-rama-kirana-sales-${reportPeriod}.csv`;
    a.click();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form onSubmit={handleCounterSale} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3 h-fit">
        <h3 className="font-bold text-gray-900">Record Offline Counter Sale</h3>
        <input
          type="text" placeholder="Customer Name"
          value={customerName} onChange={(e) => setCustomerName(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
        />
        <select
          value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
        >
          <option value="">-- Quick Cash Amount (No Product) --</option>
          {products.map((p) => (
            <option key={p._id} value={p._id}>{p.name} - ₹{p.price} (Stock: {p.stock})</option>
          ))}
        </select>
        {selectedProductId ? (
          <input
            type="number" min="1" required placeholder="Quantity"
            value={qty} onChange={(e) => setQty(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
        ) : (
          <input
            type="number" min="1" required placeholder="Total Amount (₹)"
            value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
        )}
        <select
          value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
        >
          <option value="Cash">Cash</option>
          <option value="PhonePe QR">PhonePe QR</option>
        </select>
        <button type="submit" className="w-full py-2.5 bg-green-700 text-white font-semibold rounded-xl text-sm cursor-pointer">
          Record Sale
        </button>
      </form>

      <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {['daily', 'weekly', 'monthly'].map((p) => (
              <button
                key={p} onClick={() => setReportPeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize cursor-pointer ${
                  reportPeriod === p ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-700'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            onClick={exportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        {report && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-green-50 rounded-xl">
              <p className="text-xs text-green-800">Total Revenue</p>
              <p className="text-xl font-bold text-green-900">₹{report.totalRevenue}</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-600">Online Orders</p>
              <p className="text-xl font-bold">₹{report.onlineRevenue}</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-600">Counter Sales</p>
              <p className="text-xl font-bold">₹{report.counterRevenue}</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-600">Completed Orders</p>
              <p className="text-xl font-bold">{report.completedOrdersCount}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ToolsTab({ notes, expenses, customers, onRefresh, showToast }) {
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [custName, setCustName] = useState('');
  const [custAmount, setCustAmount] = useState('');
  const [calcExpr, setCalcExpr] = useState('');

  const handleCalc = (val) => {
    if (val === 'C') return setCalcExpr('');
    if (val === '=') {
      try {
        // Safe basic arithmetic evaluation
        const sanitized = calcExpr.replace(/[^0-9+\-*/.()]/g, '');
        const res = Function(`"use strict"; return (${sanitized})`)();
        setCalcExpr(String(res));
      } catch {
        setCalcExpr('Error');
      }
      return;
    }
    setCalcExpr((prev) => prev + val);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Calculator */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
        <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
          <CalcIcon className="w-5 h-5 text-green-700" /> Shop Calculator
        </h3>
        <input
          type="text" readOnly value={calcExpr || '0'}
          className="w-full text-right text-2xl font-bold p-3 bg-gray-50 border border-gray-200 rounded-xl mb-3"
        />
        <div className="grid grid-cols-4 gap-2">
          {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '=', '+'].map((btn) => (
            <button
              key={btn} onClick={() => handleCalc(btn)}
              className={`py-3 rounded-xl font-bold text-lg cursor-pointer ${
                btn === '=' ? 'bg-green-700 text-white' : 'bg-gray-100 hover:bg-gray-200'
              }`}
            >
              {btn}
            </button>
          ))}
          <button onClick={() => handleCalc('C')} className="col-span-4 py-2 bg-red-50 text-red-700 font-bold rounded-xl cursor-pointer">
            Clear
          </button>
        </div>
      </div>

      {/* Digital Notebook */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <h3 className="font-bold text-gray-900">Daily Notes & Reminders</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/api/admin/tools/notes', {
              method: 'POST',
              body: JSON.stringify({ title: noteTitle, content: noteContent }),
            });
            setNoteTitle(''); setNoteContent('');
            showToast('Note saved');
            onRefresh();
          }}
          className="space-y-2"
        >
          <input required placeholder="Note Title" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
          <textarea required placeholder="Write note or reminder..." value={noteContent} onChange={(e) => setNoteContent(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" rows={2} />
          <button type="submit" className="px-4 py-2 bg-green-700 text-white rounded-xl text-sm font-semibold cursor-pointer">Save Note</button>
        </form>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {notes.map((n) => (
            <div key={n._id} className="p-2.5 bg-gray-50 rounded-xl flex justify-between items-start text-sm">
              <div>
                <p className="font-semibold">{n.title}</p>
                <p className="text-gray-600 text-xs">{n.content}</p>
              </div>
              <button onClick={async () => { await apiRequest(`/api/admin/tools/notes/${n._id}`, { method: 'DELETE' }); onRefresh(); }} className="text-red-500 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Shop Expenses */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <h3 className="font-bold text-gray-900">Shop Expenses</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/api/admin/tools/expenses', {
              method: 'POST',
              body: JSON.stringify({ title: expTitle, amount: Number(expAmount) }),
            });
            setExpTitle(''); setExpAmount('');
            showToast('Expense recorded');
            onRefresh();
          }}
          className="flex gap-2"
        >
          <input required placeholder="Expense (e.g. Transport)" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm" />
          <input required type="number" placeholder="₹" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="w-24 px-3 py-2 border border-gray-300 rounded-xl text-sm" />
          <button type="submit" className="px-3 py-2 bg-green-700 text-white rounded-xl text-sm font-semibold cursor-pointer">Add</button>
        </form>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {expenses.map((ex) => (
            <div key={ex._id} className="flex justify-between p-2 bg-gray-50 rounded-xl text-sm">
              <span>{ex.title}</span>
              <span className="font-bold text-red-700">₹{ex.amount}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Pending Payments */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <h3 className="font-bold text-gray-900">Customer Pending Payments (Khata)</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/api/admin/tools/customers', {
              method: 'POST',
              body: JSON.stringify({ customerName: custName, pendingAmount: Number(custAmount) }),
            });
            setCustName(''); setCustAmount('');
            showToast('Pending payment added');
            onRefresh();
          }}
          className="flex gap-2"
        >
          <input required placeholder="Customer Name" value={custName} onChange={(e) => setCustName(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm" />
          <input required type="number" placeholder="₹" value={custAmount} onChange={(e) => setCustAmount(e.target.value)} className="w-24 px-3 py-2 border border-gray-300 rounded-xl text-sm" />
          <button type="submit" className="px-3 py-2 bg-green-700 text-white rounded-xl text-sm font-semibold cursor-pointer">Add</button>
        </form>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {customers.map((c) => (
            <div key={c._id} className="flex justify-between items-center p-2 bg-gray-50 rounded-xl text-sm">
              <span className={c.isSettled ? 'line-through text-gray-400' : 'font-medium'}>{c.customerName}</span>
              <div className="flex items-center gap-2">
                <span className="font-bold">₹{c.pendingAmount}</span>
                {!c.isSettled && (
                  <button
                    onClick={async () => {
                      await apiRequest(`/api/admin/tools/customers/${c._id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ isSettled: true }),
                      });
                      onRefresh();
                    }}
                    className="p-1 bg-green-100 text-green-700 rounded cursor-pointer"
                    title="Mark Settled"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SettingsTab({ admin, setAdmin, showToast }) {
  const [newPassword, setNewPassword] = useState('');
  const [shop, setShop] = useState({
    shopName: '', ownerName: '', phone: '', whatsappNumber: '',
    address: '', googleMapsUrl: '', openingHours: '', closingHours: '', logoUrl: '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');

  useEffect(() => {
    apiRequest('/api/admin/settings/shop').then(setShop).catch(() => {});
  }, []);

  const saveShopSettings = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    ['shopName', 'ownerName', 'phone', 'whatsappNumber', 'address', 'googleMapsUrl', 'openingHours', 'closingHours']
      .forEach((k) => fd.append(k, shop[k] || ''));
    if (logoFile) fd.append('logo', logoFile);

    const updated = await apiRequest('/api/admin/settings/shop', { method: 'PUT', body: fd });
    setShop(updated);
    setLogoFile(null);
    setLogoPreview('');
    showToast('Shop settings saved! Customer website updated.');
  };

  const toggleWhatsApp = async () => {
    const res = await apiRequest('/api/auth/settings', {
      method: 'PUT',
      body: JSON.stringify({ whatsappEnabled: !admin.whatsappEnabled }),
    });
    setAdmin({ ...admin, whatsappEnabled: res.whatsappEnabled });
    showToast('WhatsApp preference updated');
  };

  const updatePassword = async (e) => {
    e.preventDefault();
    await apiRequest('/api/auth/settings', {
      method: 'PUT',
      body: JSON.stringify({ newPassword }),
    });
    setNewPassword('');
    showToast('Password updated');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={saveShopSettings} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <h3 className="font-bold text-gray-900">Shop Settings (Visible on Customer Website)</h3>
        <input placeholder="Shop Name" value={shop.shopName} onChange={(e) => setShop({ ...shop, shopName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
        <input placeholder="Owner Name" value={shop.ownerName} onChange={(e) => setShop({ ...shop, ownerName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="Owner Mobile Number" value={shop.phone} onChange={(e) => setShop({ ...shop, phone: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
          <input placeholder="WhatsApp Number" value={shop.whatsappNumber} onChange={(e) => setShop({ ...shop, whatsappNumber: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
        </div>
        <textarea placeholder="Complete Shop Address" value={shop.address} onChange={(e) => setShop({ ...shop, address: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" rows={2} />
        <input placeholder="Google Maps Link (https://maps.google.com/...)" value={shop.googleMapsUrl} onChange={(e) => setShop({ ...shop, googleMapsUrl: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="Opening Time (e.g. 07:00 AM)" value={shop.openingHours} onChange={(e) => setShop({ ...shop, openingHours: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
          <input placeholder="Closing Time (e.g. 09:30 PM)" value={shop.closingHours} onChange={(e) => setShop({ ...shop, closingHours: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Shop Logo</label>
          <input
            type="file" accept="image/*"
            onChange={(e) => {
              const f = e.target.files[0];
              setLogoFile(f || null);
              if (f) setLogoPreview(URL.createObjectURL(f));
            }}
            className="text-xs"
          />
          {(logoPreview || shop.logoUrl) && (
            <img src={logoPreview || shop.logoUrl} alt="Shop Logo" className="mt-2 w-16 h-16 object-cover rounded-xl border border-gray-200" />
          )}
        </div>
        <button type="submit" className="w-full py-2.5 bg-green-700 text-white rounded-xl text-sm font-semibold cursor-pointer">
          Save Shop Settings
        </button>
      </form>

      <div className="space-y-6">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
          <h3 className="font-bold text-gray-900">WhatsApp Order Notifications</h3>
          <p className="text-sm text-gray-600">
            Status: {admin.whatsappConfigured ? (
              <span className="text-green-700 font-semibold">Configured</span>
            ) : (
              <span className="text-amber-700 font-semibold">Not Configured (Add WHATSAPP_API_TOKEN & WHATSAPP_PHONE_NUMBER_ID in backend/.env)</span>
            )}
          </p>
          <button
            onClick={toggleWhatsApp}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
              admin.whatsappEnabled ? 'bg-green-700 text-white' : 'bg-gray-200 text-gray-800'
            }`}
          >
            {admin.whatsappEnabled ? 'WhatsApp Updates: ON' : 'WhatsApp Updates: OFF'}
          </button>
        </div>

        <form onSubmit={updatePassword} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
          <h3 className="font-bold text-gray-900">Change Owner Password</h3>
          <input
            type="password" required minLength={6} placeholder="New Password (min 6 chars)"
            value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
          <button type="submit" className="px-4 py-2 bg-green-700 text-white rounded-xl text-sm font-semibold cursor-pointer">
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
