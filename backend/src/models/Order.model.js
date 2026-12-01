import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  menuItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MenuItem',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  notes: {
    type: String,
    default: '',
  },
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    tableNumber: {
      type: String, // e.g. "T1", "T6"
      required: true,
      uppercase: true,
    },
    source: {
      type: String,
      enum: ['QR', 'WAITER'],
      default: 'QR',
    },
    items: [orderItemSchema],
    status: {
      type: String,
      enum: ['NEW', 'PREPARING', 'READY', 'SERVED'],
      default: 'NEW',
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID'],
      default: 'PENDING',
    },
    paymentMethod: {
      type: String,
      enum: ['CASH', 'CARD', 'DIGITAL', 'UNPAID'],
      default: 'UNPAID',
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    readyAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes per SRS Page 5 & Page 11
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ tableNumber: 1, paymentStatus: 1 });

export const Order = mongoose.model('Order', orderSchema);
