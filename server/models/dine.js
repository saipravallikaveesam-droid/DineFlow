import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';

const model = (name, def) =>
  mongoose.model(name, new mongoose.Schema(def, { timestamps: true }));

export const Item = model('Item', {
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, default: 'Main' },
  price: { type: Number, min: 0, required: true },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
  isVegetarian: { type: Boolean, default: true },
  available: { type: Boolean, default: true },
});

export const Table = model('Table', {
  number: { type: Number, unique: true, required: true },
  seats: { type: Number, min: 1, required: true },
  status: { type: String, enum: ['Free', 'Occupied', 'Reserved'], default: 'Free' },
  qrToken: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
    select: false,
    default: () => randomBytes(32).toString('hex'),
  },
});

export const Stock = model('Stock', {
  name: { type: String, required: true },
  quantity: { type: Number, min: 0, default: 0 },
  unit: { type: String, default: 'kg' },
  minimum: { type: Number, min: 0, default: 5 },
});

const resSchema = new mongoose.Schema({
  code: { type: String, unique: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  size: { type: Number, min: 1, required: true },
  table: { type: Number, required: true },
  status: {
    type: String,
    enum: ['Pending', 'Confirmed', 'Cancelled', 'Completed', 'Booked'],
    default: 'Confirmed',
  },
}, { timestamps: true });

resSchema.index(
  { table: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['Pending', 'Confirmed', 'Booked'] } } }
);

export const Reservation = mongoose.model('Reservation', resSchema);

export const Order = model('Order', {
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  orderNumber: { type: String, unique: true },
  table: Number,
  orderType: { type: String, enum: ['dine-in', 'takeaway'], default: 'dine-in' },
  items: [{
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },
    name: String,
    price: Number,
    qty: { type: Number, min: 1 },
  }],
  note: String,
  status: {
    type: String,
    enum: ['Pending', 'Preparing', 'Ready', 'Completed', 'Served', 'Cancelled'],
    default: 'Pending',
  },
  subtotal: Number,
  discount: Number,
  tax: Number,
  service: Number,
  total: Number,
  paid: { type: Boolean, default: false },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed', 'Refunded'], default: 'Pending' },
  method: { type: String, enum: ['Cash', 'Card', 'UPI', 'Pending'] },
  invoiceNumber: String,
});

