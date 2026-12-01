import mongoose from 'mongoose';

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String, // e.g. "T1" through "T12"
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    capacity: {
      type: Number,
      default: 4,
    },
    qrSlug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['FREE', 'OCCUPIED', 'BILLING'],
      default: 'FREE',
    },
    activeOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    // Position for 3D Café floor map
    coordinates: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      z: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

tableSchema.index({ tableNumber: 1, qrSlug: 1 });

export const Table = mongoose.model('Table', tableSchema);
