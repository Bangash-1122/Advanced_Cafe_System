import mongoose from 'mongoose';

const dayClosingSchema = new mongoose.Schema(
  {
    dateKey: {
      type: String, // YYYY-MM-DD
      required: true,
      unique: true,
    },
    totalOrders: {
      type: Number,
      required: true,
      default: 0,
    },
    grossSales: {
      type: Number,
      required: true,
      default: 0,
    },
    paymentBreakdown: {
      cash: { type: Number, default: 0 },
      card: { type: Number, default: 0 },
      digital: { type: Number, default: 0 },
    },
    totalExpenses: {
      type: Number,
      required: true,
      default: 0,
    },
    netProfit: {
      type: Number,
      required: true,
      default: 0,
    },
    cashDiscrepancy: {
      type: Number,
      required: true,
      default: 0,
    },
    closedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const DayClosing = mongoose.model('DayClosing', dayClosingSchema);
