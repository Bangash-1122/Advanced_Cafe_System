import mongoose from 'mongoose';

const vendorLedgerEntrySchema = new mongoose.Schema({
  amount: { type: Number, required: true },
  type: { type: String, enum: ['PURCHASE', 'PAYMENT'], required: true },
  method: { type: String, enum: ['CASH', 'BANK_TRANSFER', 'CHEQUE'], default: 'BANK_TRANSFER' },
  note: { type: String, default: '' },
  date: { type: Date, default: Date.now },
});

const vendorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    supplyType: {
      type: String,
      default: 'Coffee Beans & Dairy',
    },
    phone: {
      type: String,
      required: true,
    },
    balanceDue: {
      type: Number,
      default: 0,
    },
    totalPaid: {
      type: Number,
      default: 0,
    },
    ledger: [vendorLedgerEntrySchema],
  },
  {
    timestamps: true,
  }
);

export const Vendor = mongoose.model('Vendor', vendorSchema);
