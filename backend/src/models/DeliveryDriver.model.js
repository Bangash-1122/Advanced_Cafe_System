import mongoose from 'mongoose';

const geoPointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
      required: true,
    },
    coordinates: {
      // [longitude, latitude] per MongoDB 2dsphere GeoJSON specification
      type: [Number],
      required: true,
      validate: {
        validator: (val) => Array.isArray(val) && val.length === 2 && val.every(Number.isFinite),
        message: 'Coordinates must be [longitude, latitude]',
      },
    },
  },
  { _id: false }
);

const deliveryDriverSchema = new mongoose.Schema(
  {
    vehicleCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    riderName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '+1 555-0199',
    },
    status: {
      type: String,
      enum: ['IDLE', 'AT_VENDOR', 'EN_ROUTE', 'DELIVERED'],
      default: 'EN_ROUTE',
    },
    location: {
      type: geoPointSchema,
      default: () => ({ type: 'Point', coordinates: [-74.0028, 40.7248] }),
    },
    destination: {
      type: geoPointSchema,
      default: () => ({ type: 'Point', coordinates: [-73.9982, 40.7224] }),
    },
    activeVendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
    },
    speedKmh: {
      type: Number,
      default: 24,
      min: 0,
    },
    heading: {
      type: Number,
      default: 115,
    },
    etaMinutes: {
      type: Number,
      default: 6,
      min: 0,
    },
    distanceToCafeMeters: {
      type: Number,
      default: 480,
      min: 0,
    },
    routeHistory: {
      type: [[Number]], // Array of [longitude, latitude] breadcrumbs
      default: [],
    },
    lastGpsFix: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// MongoDB 2dsphere geospatial index for real-time proximity & $geoNear queries
deliveryDriverSchema.index({ location: '2dsphere' });
deliveryDriverSchema.index({ destination: '2dsphere' });

export const DeliveryDriver = mongoose.model('DeliveryDriver', deliveryDriverSchema);
