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
    address: {
      type: String,
      default: 'Downtown Roastery District',
    },
    // MongoDB GeoJSON location [longitude, latitude]
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [-74.0068, 40.7268],
      },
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

vendorSchema.index({ location: '2dsphere' });

export const Vendor = mongoose.model('Vendor', vendorSchema);
