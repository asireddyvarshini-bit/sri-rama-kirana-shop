import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Phone,
  MapPin,
  QrCode,
  X,
  CheckCircle2,
  Languages,
  Lock,
} from 'lucide-react';
import { CATEGORIES, TRANSLATIONS } from '../i18n/translations';
import { apiRequest } from '../utils/api';
import AiVoiceAssistant from '../components/AiVoiceAssistant';

export default function CustomerStore() {
  const [lang, setLang] = useState('en');
  const t = TRANSLATIONS[lang];

  const [shopInfo, setShopInfo] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');

  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);

  useEffect(() => {
    apiRequest('/api/public/shop-info').then(setShopInfo).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    if (search.trim().length > 2 && selectedCategory === 'All') {
      apiRequest(`/api/public/smart-search?q=${encodeURIComponent(search.trim())}`)
        .then((res) => setProducts(res.products || []))
        .catch(() => setProducts([]))
        .finally(() => setLoading(false));
      return;
    }

    const params = new URLSearchParams();
    if (selectedCategory !== 'All') params.set('category', selectedCategory);
    if (search.trim()) params.set('search', search.trim());

    apiRequest(`/api/public/products?${params.toString()}`)
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [selectedCategory, search]);

  const addToCart = (product) => {
    setOrderSuccess(null);
    setCart((prev) => {
      const existing = prev.find((i) => i._id === product._id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i._id === product._id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item._id !== id) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          if (next > item.stock) return item;
          return { ...item, quantity: next };
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item._id !== id));
  };

  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const totalAmount = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setOrderError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/public/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerPhone,
          paymentMethod,
          items: cart.map((i) => ({ productId: i._id, quantity: i.quantity })),
        }),
      });
      setOrderSuccess(res.order);
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-green-700 text-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-white text-green-700 p-1.5 rounded-xl shadow-sm overflow-hidden w-10 h-10 flex items-center justify-center">
              {shopInfo?.logoUrl ? (
                <img src={shopInfo.logoUrl} alt="Logo" className="w-full h-full object-cover rounded-lg" />
              ) : (
                <Store className="w-6 h-6" />
              )}
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight leading-tight">
                {shopInfo?.name || t.shopName}
              </h1>
              <p className="text-xs text-green-100 hidden sm:block">{t.welcome}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
              className="flex items-center gap-1.5 bg-green-800 hover:bg-green-900 px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer"
              title="Switch Language"
            >
              <Languages className="w-4 h-4" />
              <span>{lang === 'en' ? 'తెలుగు' : 'English'}</span>
            </button>

            <button
              onClick={() => setQrOpen(true)}
              className="hidden sm:flex items-center gap-1.5 bg-green-800 hover:bg-green-900 px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>{t.scanQr}</span>
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 bg-white text-green-800 hover:bg-green-50 px-3.5 py-2 rounded-xl text-sm font-bold shadow-sm transition cursor-pointer"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>{t.cart}</span>
              {totalItems > 0 && (
                <span className="bg-green-700 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        {/* Welcome banner on mobile */}
        <p className="text-sm text-gray-600 mb-4 sm:hidden">{t.welcome}</p>

        {/* Search Bar */}
        <div className="relative mb-5">
          <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-11 pr-4 py-3 border border-gray-200 rounded-2xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-600 text-base"
          />
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-green-700 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {t.categories[cat] || cat}
            </button>
          ))}
        </div>

        {/* Products Section */}
        <h2 className="text-xl font-bold text-gray-900 mb-4">{t.todaysProducts}</h2>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 bg-gray-100 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-2xl border border-gray-100">
            <p className="text-gray-500">No products found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((product) => {
              const inCart = cart.find((i) => i._id === product._id);
              const outOfStock = product.stock <= 0;
              return (
                <div
                  key={product._id}
                  className="bg-white border border-gray-200 rounded-2xl p-3.5 flex flex-col justify-between shadow-sm hover:shadow-md transition"
                >
                  <div>
                    <div className="aspect-square w-full bg-green-50 rounded-xl mb-3 overflow-hidden flex items-center justify-center">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Store className="w-12 h-12 text-green-300" />
                      )}
                    </div>
                    <h3 className="font-bold text-gray-900 text-base leading-snug">
                      {lang === 'te' && product.nameTe ? product.nameTe : product.name}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">{product.unit}</p>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-baseline justify-between mb-2.5">
                      <span className="text-lg font-extrabold text-green-700">
                        ₹{product.price}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          outOfStock ? 'text-red-600' : 'text-gray-500'
                        }`}
                      >
                        {outOfStock
                          ? t.outOfStock
                          : `${t.available}: ${product.stock}`}
                      </span>
                    </div>

                    {inCart ? (
                      <div className="flex items-center justify-between bg-green-700 text-white rounded-xl p-1">
                        <button
                          onClick={() => updateQty(product._id, -1)}
                          className="p-2 hover:bg-green-800 rounded-lg cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-bold text-base">{inCart.quantity}</span>
                        <button
                          onClick={() => updateQty(product._id, 1)}
                          disabled={inCart.quantity >= product.stock}
                          className="p-2 hover:bg-green-800 rounded-lg disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addToCart(product)}
                        disabled={outOfStock}
                        className="w-full py-2.5 px-3 bg-green-700 hover:bg-green-800 disabled:bg-gray-300 text-white font-semibold rounded-xl text-sm transition cursor-pointer"
                      >
                        {outOfStock ? t.outOfStock : t.addToCart}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-200 mt-10 py-6 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-gray-600">
          <div>
            <p className="font-bold text-gray-900 mb-1">{t.contactUs}</p>
            <p className="flex items-center gap-1.5">
              <Phone className="w-4 h-4 text-green-700" />
              <span>{shopInfo?.phone || '+91 98765 43210'}</span>
            </p>
            <p className="flex items-center gap-1.5 mt-1">
              <MapPin className="w-4 h-4 text-green-700" />
              <span>{shopInfo?.address || 'Main Road, Near Ramalayam Temple'}</span>
              {shopInfo?.googleMapsUrl && (
                <a href={shopInfo.googleMapsUrl} target="_blank" rel="noreferrer" className="text-green-700 underline ml-1">
                  Map
                </a>
              )}
            </p>
            {shopInfo?.openingHours && (
              <p className="text-xs text-gray-500 mt-1">
                Hours: {shopInfo.openingHours} – {shopInfo.closingHours}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setQrOpen(true)}
              className="flex items-center gap-1.5 text-green-700 hover:underline font-medium cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              {t.scanQr}
            </button>
            <Link
              to="/owner/login"
              className="flex items-center gap-1.5 text-gray-600 hover:text-green-700 font-medium"
            >
              <Lock className="w-4 h-4" />
              {t.ownerLogin}
            </Link>
          </div>
        </div>
      </footer>

      {/* Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-xl">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">{t.yourCart}</h2>
              <button
                onClick={() => setCartOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {orderSuccess ? (
                <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center">
                  <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-3" />
                  <p className="font-bold text-green-900 text-base mb-2">
                    {t.orderSuccess}
                  </p>
                  <p className="text-sm text-green-800">
                    {t.orderNumber}: <span className="font-bold">{orderSuccess.orderNumber}</span>
                  </p>
                  <p className="text-sm text-green-800 mt-1">
                    {t.total}: <span className="font-bold">₹{orderSuccess.totalAmount}</span>
                  </p>
                </div>
              ) : cart.length === 0 ? (
                <p className="text-gray-500 text-center py-10">{t.emptyCart}</p>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between gap-3 bg-gray-50 p-3 rounded-xl"
                      >
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 text-sm">
                            {lang === 'te' && item.nameTe ? item.nameTe : item.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            ₹{item.price} × {item.quantity} = ₹{item.price * item.quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => updateQty(item._id, -1)}
                            className="p-1.5 bg-white border border-gray-200 rounded-lg cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-bold text-sm">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(item._id, 1)}
                            className="p-1.5 bg-white border border-gray-200 rounded-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => removeFromCart(item._id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handlePlaceOrder} className="space-y-3 pt-4 border-t border-gray-200">
                    <div className="flex justify-between text-lg font-bold text-gray-900">
                      <span>{t.total}</span>
                      <span className="text-green-700">₹{totalAmount}</span>
                    </div>

                    {orderError && (
                      <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl">
                        {orderError}
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t.customerName}
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t.mobileNumber}
                      </label>
                      <input
                        type="tel"
                        required
                        pattern="[0-9]{10}"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="9876543210"
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t.paymentMethod}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {['Cash', 'PhonePe QR'].map((method) => (
                          <button
                            type="button"
                            key={method}
                            onClick={() => setPaymentMethod(method)}
                            className={`py-2.5 px-3 rounded-xl border text-sm font-medium cursor-pointer ${
                              paymentMethod === method
                                ? 'border-green-700 bg-green-50 text-green-800'
                                : 'border-gray-200 text-gray-700'
                            }`}
                          >
                            {method === 'Cash' ? t.cash : t.phonePe}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 bg-green-700 hover:bg-green-800 text-white font-bold rounded-xl text-base transition cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? t.placingOrder : t.placeOrder}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Shop QR Code Modal */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-2">{t.shopName}</h3>
            <p className="text-sm text-gray-600 mb-4">{t.scanQr}</p>
            {shopInfo?.qrDataUrl && (
              <img
                src={shopInfo.qrDataUrl}
                alt="Shop QR Code"
                className="mx-auto w-56 h-56 border border-gray-200 rounded-xl p-2"
              />
            )}
            <p className="text-xs text-gray-500 mt-3 break-all">{shopInfo?.storeUrl}</p>
            <button
              onClick={() => setQrOpen(false)}
              className="mt-5 w-full py-2.5 bg-green-700 text-white font-semibold rounded-xl cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
      {/* Floating AI & Voice Assistant */}
      <AiVoiceAssistant lang={lang} onAddToCart={addToCart} />
    </div>
  );
}
