process.env.USE_MEMORY_DB = 'true';
process.env.PORT = '5055';

const assert = require('assert');
const { startServer } = require('./server');
const { disconnectDB } = require('./config/db');

async function runTests() {
  const server = await startServer();
  const base = 'http://localhost:5055';

  try {
    // 1. Health check
    const health = await fetch(`${base}/api/health`).then((r) => r.json());
    assert.strictEqual(health.status, 'ok');

    // 2. Public products privacy check (11 online, 1 private)
    const publicProducts = await fetch(`${base}/api/public/products`).then((r) => r.json());
    assert.strictEqual(publicProducts.length, 11, 'Should only expose 11 online products');
    assert.ok(!publicProducts.some((p) => p.name.includes('Private')), 'Private product must not be exposed');

    // 3. Protected admin route check
    const unauth = await fetch(`${base}/api/admin/orders`);
    assert.strictEqual(unauth.status, 401, 'Admin route must require auth');

    // 4. Owner login
    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'owner', password: 'kirana123' }),
    }).then((r) => r.json());
    assert.ok(loginRes.token, 'Owner login should return JWT');
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${loginRes.token}`,
    };

    // 5. Customer places an order
    const targetProduct = publicProducts[0];
    const initialStock = targetProduct.stock;
    const orderRes = await fetch(`${base}/api/public/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Ramesh',
        customerPhone: '9876543210',
        paymentMethod: 'Cash',
        items: [{ productId: targetProduct._id, quantity: 2 }],
      }),
    }).then((r) => r.json());
    assert.ok(orderRes.order._id, 'Order should be created');
    const orderId = orderRes.order._id;

    // 6. Owner updates order to Completed -> stock deducted once
    await fetch(`${base}/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status: 'Completed' }),
    }).then((r) => r.json());

    // Call Completed again to ensure stock is NOT deducted twice
    await fetch(`${base}/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status: 'Completed' }),
    }).then((r) => r.json());

    const updatedPublic = await fetch(`${base}/api/public/products`).then((r) => r.json());
    const updatedProduct = updatedPublic.find((p) => p._id === targetProduct._id);
    assert.strictEqual(updatedProduct.stock, initialStock - 2, 'Stock must be deducted exactly once');

    // 7. Record offline counter sale
    const counterRes = await fetch(`${base}/api/admin/sales/counter`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ customerName: 'Walk-in', paymentMethod: 'PhonePe QR', totalAmount: 250 }),
    });
    assert.strictEqual(counterRes.status, 201);

    // 8. Dashboard stats check
    const dash = await fetch(`${base}/api/admin/sales/dashboard`, { headers: authHeaders }).then((r) => r.json());
    assert.strictEqual(dash.completedOrders, 1);
    assert.strictEqual(dash.todaySales, targetProduct.price * 2 + 250);

    console.log('ALL_E2E_TESTS_PASSED');
  } finally {
    server.close();
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('E2E_TEST_FAILED:', err);
  process.exit(1);
});
