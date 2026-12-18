const { test, after, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');

// Isolated signing key; these tests never connect to a database or provider.
process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
const app = require('../index');
const User = require('../models/User');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const server = app.listen(0);
const owner = '507f1f77bcf86cd799439011';
const stranger = '507f1f77bcf86cd799439012';
const orderId = '507f1f77bcf86cd799439013';
const storedOrder = { _id: orderId, user: owner, totalAmount: 400 };

after(() => server.close());
afterEach(() => mock.restoreAll());

function authenticate(id, role = 'user') {
  mock.method(User, 'findById', () => ({ select: async () => ({ _id: id, role }) }));
  return { Authorization: `Bearer ${jwt.sign({ id }, process.env.JWT_SECRET)}` };
}

function mockOrderLookup() {
  mock.method(Order, 'findOne', async filter => {
    if (filter._id !== orderId) return null;
    return !filter.user || String(filter.user) === owner ? storedOrder : null;
  });
}

const url = path => `http://127.0.0.1:${server.address().port}${path}`;

test('owner can read their order', async () => {
  const headers = authenticate(owner);
  mockOrderLookup();
  const response = await fetch(url(`/api/orders/${orderId}`), { headers });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).user, owner);
});

test('another user cannot read the order or its shipping data', async () => {
  const headers = authenticate(stranger);
  mockOrderLookup();
  const response = await fetch(url(`/api/orders/${orderId}`), { headers });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { message: 'Order not found' });
});

test('admin can read another user order', async () => {
  const headers = authenticate(stranger, 'admin');
  mockOrderLookup();
  const response = await fetch(url(`/api/orders/${orderId}`), { headers });
  assert.equal(response.status, 200);
  await response.body.cancel();
});

test('ordinary user cannot list all orders or update order status', async () => {
  const headers = { ...authenticate(owner), 'Content-Type': 'application/json' };
  assert.equal((await fetch(url('/api/orders'), { headers })).status, 403);
  const response = await fetch(url(`/api/orders/${orderId}/status`), {
    method: 'PUT', headers, body: JSON.stringify({ orderStatus: 'Delivered' }),
  });
  assert.equal(response.status, 403);
  await response.body.cancel();
});

test('checkout ignores client price and paid status', async () => {
  const headers = { ...authenticate(owner), 'Content-Type': 'application/json' };
  mock.method(Cart, 'findOne', () => ({ populate: async () => ({ items: [{
    product: { _id: orderId, name: 'Test shirt', image: 'https://example.com/shirt.png', price: 200 },
    quantity: 2, size: 'M', color: 'Blue',
  }] }) }));
  let saved;
  mock.method(Order, 'create', async value => { saved = value; return { _id: orderId, ...value }; });
  mock.method(Cart, 'findOneAndDelete', async filter => {
    assert.equal(String(filter.user), owner);
  });
  const response = await fetch(url('/api/orders'), {
    method: 'POST', headers,
    body: JSON.stringify({ paymentMethod: 'COD', paymentStatus: 'Paid', totalAmount: 1,
      shippingAddress: { fullName: 'Test Buyer', phone: '0000000000', address: 'Test only', city: 'Test', state: 'Test', pincode: '000000' } }),
  });
  assert.equal(response.status, 201);
  assert.equal(saved.totalAmount, 400);
  assert.equal(saved.paymentStatus, 'Pending');
  assert.equal(String(saved.user), owner);
  await response.body.cancel();
});
