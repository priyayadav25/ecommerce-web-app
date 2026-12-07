const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const SECRET = process.env.JWT_SECRET || 'change_this_secret';
mongoose
  .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ecommerce')
  .then(() => { console.log('MongoDB connected'); if (typeof seed === 'function') seed(); })
  .catch((e) => console.error('MongoDB connection error:', e.message));

// ---------- Authentication (JWT + bcrypt) ----------
const User = mongoose.model('User', new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true },
  password: String,
  role: { type: String, default: 'user' },
}));
const sign = (u) => jwt.sign({ id: u._id, role: u.role, name: u.name }, SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, name: u.name, role: u.role });
const auth = (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || '').split(' ')[1], SECRET); next(); }
  catch { res.status(401).json({ message: 'Please log in first' }); }
};
const adminOnly = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Admin access only' });

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(400).json({ message: 'Email is already registered' });
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(u), user: pub(u) });
});
app.post('/api/auth/login', async (req, res) => {
  const u = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password)))
    return res.status(400).json({ message: 'Invalid email or password' });
  res.json({ token: sign(u), user: pub(u) });
});

// ---------- Models ----------
const Product = mongoose.model('Product', new mongoose.Schema({
  name: { type: String, required: true }, description: String, category: String, price: { type: Number, required: true }, icon: { type: String, default: '🛍️' },
}));
const Order = mongoose.model('Order', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, userName: String,
  items: [{ product: String, name: String, price: Number, qty: Number }],
  total: Number, createdAt: { type: Date, default: Date.now },
}));

// Demo data: one admin account and a few products
async function seed() {
  if (!(await User.findOne({ role: 'admin' })))
    await User.create({ name: 'Admin', email: 'admin@shop.com', password: await bcrypt.hash('admin123', 10), role: 'admin' });
  if (!(await Product.countDocuments()))
    await Product.insertMany([
      { name: 'Cotton Kurta', category: 'Clothing', price: 799, icon: '👕', description: 'Soft block-print cotton kurta.' },
      { name: 'Handloom Dupatta', category: 'Clothing', price: 549, icon: '🧣', description: 'Handwoven dupatta.' },
      { name: 'Leather Jutti', category: 'Footwear', price: 1199, icon: '👞', description: 'Traditional handcrafted jutti.' },
      { name: 'Brass Lamp', category: 'Home Decor', price: 649, icon: '🪔', description: 'Polished brass diya stand.' },
      { name: 'Ceramic Mug', category: 'Home Decor', price: 299, icon: '☕', description: 'Hand-painted ceramic mug.' },
      { name: 'Jute Bag', category: 'Accessories', price: 399, icon: '👜', description: 'Eco-friendly jute tote bag.' },
    ]);
}

// ---------- Product routes ----------
app.get('/api/products', async (req, res) => {
  const { search, category, maxPrice } = req.query, q = {};
  if (search) q.name = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (category) q.category = category;
  if (maxPrice) q.price = { $lte: Number(maxPrice) };
  res.json(await Product.find(q));
});
app.post('/api/products', auth, adminOnly, async (req, res) => res.status(201).json(await Product.create(req.body)));
app.put('/api/products/:id', auth, adminOnly, async (req, res) => res.json(await Product.findByIdAndUpdate(req.params.id, req.body, { new: true })));
app.delete('/api/products/:id', auth, adminOnly, async (req, res) => { await Product.findByIdAndDelete(req.params.id); res.json({ message: 'Product deleted' }); });

// ---------- Order routes ----------
app.post('/api/orders', auth, async (req, res) => {
  const items = [];
  for (const i of req.body.items || []) {
    const p = await Product.findById(i.productId);
    if (p && i.qty > 0) items.push({ product: p._id, name: p.name, price: p.price, qty: i.qty });
  }
  if (!items.length) return res.status(400).json({ message: 'Cart is empty' });
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  res.status(201).json(await Order.create({ user: req.user.id, userName: req.user.name, items, total }));
});
app.get('/api/orders/my', auth, async (req, res) => res.json(await Order.find({ user: req.user.id }).sort('-createdAt')));
app.get('/api/orders', auth, adminOnly, async (req, res) => res.json(await Order.find().sort('-createdAt')));

app.use((err, req, res, next) => res.status(500).json({ message: err.message }));
app.listen(process.env.PORT || 5000, () => console.log('Server running on http://localhost:' + (process.env.PORT || 5000)));
