import express from 'express';
import QRCode from 'qrcode';
import { randomBytes } from 'node:crypto';
import User from '../models/User.js';
import { Item, Table, Stock, Reservation, Order } from '../models/dine.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();
const changed = req => req.app.get('io').emit('changed');
const allow = (...roles) => [protect, (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Not allowed' })];
const qrTokenPattern = /^[a-f\d]{64}$/i;

async function findTableByQrToken(token) {
  if (typeof token !== 'string' || !qrTokenPattern.test(token)) return null;
  return Table.findOne({ qrToken: token });
}

async function createOrder({ entries, customer, orderType, table, note }) {
  const items = [];
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || typeof entry !== 'object' || !/^[a-f\d]{24}$/i.test(String(entry.id || ''))) continue;
    const quantity = Number(entry.qty);
    if (!Number.isSafeInteger(quantity) || quantity <= 0) continue;
    const item = await Item.findOne({ _id: entry.id, available: true });
    if (item) {
      items.push({ item: item._id, name: item.name, price: item.price, qty: quantity });
    }
  }
  if (!items.length) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = 0;
  const tax = +(subtotal * 0.05).toFixed(2);
  const service = +(subtotal * 0.05).toFixed(2);
  const total = +(subtotal + tax + service).toFixed(2);
  const orderNumber = `DF-${Date.now().toString().slice(-8)}`;
  return Order.create({
    ...(customer ? { customer } : {}),
    orderNumber,
    orderType: orderType === 'takeaway' ? 'takeaway' : 'dine-in',
    table,
    items,
    note: note || '',
    subtotal,
    discount,
    tax,
    service,
    total,
  });
}

router.get('/menu', async (req, res) => res.json(await Item.find()));

router.post('/customer/orders', protect, async (req, res) => {
  const order = await createOrder({
    entries: req.body.items,
    customer: req.user._id,
    orderType: req.body.orderType,
    table: req.body.table ? Number(req.body.table) : undefined,
    note: req.body.note,
  });
  if (!order) return res.status(400).json({ message: 'Add at least one available dish.' });
  changed(req);
  res.status(201).json(order);
});

router.get('/qr/table/:token', async (req, res) => {
  const table = await findTableByQrToken(req.params.token);
  if (!table) return res.status(404).json({ message: 'Invalid table QR code.' });
  res.json({ number: table.number, seats: table.seats });
});

router.post('/qr/orders', async (req, res) => {
  const table = await findTableByQrToken(req.body.tableToken);
  if (!table) return res.status(404).json({ message: 'Invalid table QR code.' });

  const order = await createOrder({
    entries: req.body.items,
    orderType: 'dine-in',
    table: table.number,
    note: req.body.note,
  });
  if (!order) return res.status(400).json({ message: 'Add at least one available dish.' });

  await Table.updateOne({ _id: table._id }, { status: 'Occupied' });
  changed(req);
  res.status(201).json(order);
});

router.get('/qr/orders/:id', async (req, res) => {
  const table = await findTableByQrToken(req.query.token);
  if (!table) return res.status(404).json({ message: 'Invalid table QR code.' });
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: 'Invalid order ID.' });

  const order = await Order.findOne({ _id: req.params.id, table: table.number })
    .select('orderNumber status table createdAt');
  if (!order) return res.status(404).json({ message: 'Order not found for this table.' });
  res.json(order);
});

router.get('/customer/orders', protect, async (req, res) => {
  res.json(await Order.find({ customer: req.user._id }).sort('-createdAt'));
});

router.post('/reservations', async (req, res) => {
  const { name, date, time } = req.body, size = Number(req.body.size);
  if (!name || !date || !time || !(size > 0)) return res.status(400).json({ message: 'Fill in all fields' });
  const tables = await Table.find({ seats: { $gte: size } }).sort('seats');
  for (const t of tables) {
    try {
      const code = Math.random().toString(36).slice(2, 8).toUpperCase();
      return res.json(await Reservation.create({ code, name: String(name), date: String(date), time: String(time), size, table: t.number }));
    } catch (e) { if (e.code !== 11000) throw e; }
  }
  res.status(409).json({ message: 'No table free at that time' });
});
router.get('/availability', async (req, res) => {
  const tables = await Table.find({ seats: { $gte: Number(req.query.size) || 1 } });
  const taken = await Reservation.find({ date: String(req.query.date), time: String(req.query.time), status: 'Booked' }).distinct('table');
  res.json({ free: tables.filter(t => !taken.includes(t.number)).length });
});
router.get('/reservations/:code', async (req, res) => {
  const r = await Reservation.findOne({ code: req.params.code.toUpperCase() });
  r ? res.json(r) : res.status(404).json({ message: 'Booking not found' });
});
router.delete('/reservations/:code', async (req, res) => {
  await Reservation.updateOne({ code: req.params.code.toUpperCase() }, { status: 'Cancelled' });
  res.json({ ok: true });
});

const staff = allow('admin', 'waiter', 'kitchen'), floor = allow('admin', 'waiter');
router.get('/tables', staff, async (req, res) => res.json(await Table.find().sort('number')));
router.patch('/tables/:n', floor, async (req, res) => { await Table.updateOne({ number: Number(req.params.n) }, { status: String(req.body.status) }, { runValidators: true }); changed(req); res.json({ ok: true }); });
router.get('/orders', staff, async (req, res) => res.json(await Order.find({ paid: false }).sort('createdAt')));
router.post('/orders', floor, async (req, res) => {
  const table = Number(req.body.table), items = [];
  for (const { id, qty } of req.body.items || []) {
    const m = await Item.findById(id);
    if (m && qty > 0) items.push({ name: m.name, price: m.price, qty });
  }
  if (!items.length || !(await Table.exists({ number: table }))) return res.status(400).json({ message: 'Pick a table and at least one item' });
  await Order.create({ table, items, note: req.body.note });
  await Table.updateOne({ number: table }, { status: 'Occupied' });
  changed(req); res.json({ ok: true });
});
router.patch('/orders/:id', staff, async (req, res) => { await Order.findByIdAndUpdate(req.params.id, { status: String(req.body.status) }, { runValidators: true }); changed(req); res.json({ ok: true }); });

router.post('/bill/:table', floor, async (req, res) => {
  const table = Number(req.params.table), { method, pay } = req.body;
  const orders = await Order.find({ table, paid: false });
  if (!orders.length) return res.status(400).json({ message: 'No unpaid orders' });
  const subtotal = orders.flatMap(o => o.items).reduce((s, i) => s + i.price * i.qty, 0);
  const discount = subtotal * Math.min(Math.max(Number(req.body.discount) || 0, 0), 100) / 100;
  const tax = (subtotal - discount) * 0.05, service = (subtotal - discount) * 0.05;
  const total = +(subtotal - discount + tax + service).toFixed(2);
  if (pay) {
    if (!['Cash', 'Card', 'UPI'].includes(method)) return res.status(400).json({ message: 'Choose a payment method' });
    // full amount is stored on the first order only, so sales are not double counted
    for (const [i, o] of orders.entries()) await o.set({ paid: true, method, total: i ? 0 : total }).save();
    await Table.updateOne({ number: table }, { status: 'Free' });
    changed(req);
  }
  res.json({ subtotal, discount, tax, service, total });
});

const admin = allow('admin');
const resources = { items: Item, tables: Table, stock: Stock, users: User, reservations: Reservation };
router.get('/admin/sales', admin, async (req, res) => res.json(await Order.aggregate([{ $match: { paid: true } }, { $group: { _id: '$method', total: { $sum: '$total' } } }])));
router.get('/admin/qr/:n', admin, async (req, res) => {
  const number = Number(req.params.n);
  if (!Number.isSafeInteger(number) || number < 1) return res.status(400).json({ message: 'Invalid table number.' });

  const table = await Table.findOne({ number }).select('+qrToken');
  if (!table) return res.status(404).json({ message: 'Table not found.' });
  if (!table.qrToken) {
    table.qrToken = randomBytes(32).toString('hex');
    await table.save();
  }

  const originHeader = req.get('origin');
  const requestedOrigin = typeof req.query.origin === 'string' ? req.query.origin : originHeader;
  let clientOrigin;
  try {
    clientOrigin = new URL(requestedOrigin || process.env.CLIENT_URL || 'http://localhost:5173');
  } catch {
    return res.status(400).json({ message: 'Invalid client URL configuration.' });
  }
  if (!['http:', 'https:'].includes(clientOrigin.protocol) || clientOrigin.username || clientOrigin.password) {
    return res.status(400).json({ message: 'Client URL must use HTTP or HTTPS.' });
  }
  if (originHeader && requestedOrigin !== originHeader) {
    let requestOrigin;
    try {
      requestOrigin = new URL(originHeader);
    } catch {
      return res.status(400).json({ message: 'Invalid request origin.' });
    }
    if (clientOrigin.origin !== requestOrigin.origin) {
      return res.status(400).json({ message: 'QR URL origin must match the admin page.' });
    }
  }

  const url = new URL('/', clientOrigin.origin);
  url.searchParams.set('qr', table.qrToken);
  res.json({
    src: await QRCode.toDataURL(url.toString(), { errorCorrectionLevel: 'H', margin: 2, width: 512 }),
    url: url.toString(),
  });
});
router.get('/admin/:r', admin, async (req, res) => res.json(await resources[req.params.r]?.find().select('-password')));
router.post('/admin/:r', admin, async (req, res) => {
  await resources[req.params.r].create(req.body); res.json({ ok: true });
});
router.delete('/admin/:r/:id', admin, async (req, res) => { await resources[req.params.r].findByIdAndDelete(req.params.id); res.json({ ok: true }); });
export default router;
