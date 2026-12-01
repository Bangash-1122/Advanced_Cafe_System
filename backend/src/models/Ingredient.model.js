import mongoose from 'mongoose';

const ingredientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    category: {
      type: String,
      default: 'Dairy & Coffee',
    },
    unit: {
      type: String,
      required: true,
      enum: ['g', 'kg', 'ml', 'L', 'pcs', 'shots', 'slices'],
    },
    currentStock: {
      type: Number,
      required: true,
      min: 0,
    },
    reorderLevel: {
      type: Number,
      required: true,
      default: 10,
    },
    unitCost: {
      type: Number,
      required: true,
      default: 0,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

ingredientSchema.virtual('isLowStock').get(function () {
  return this.currentStock <= this.reorderLevel;
});

export const Ingredient = mongoose.model('Ingredient', ingredientSchema);
