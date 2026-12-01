import mongoose from 'mongoose';

const recipeItemSchema = new mongoose.Schema({
  ingredientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ingredient',
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 0.1,
  },
});

const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['Coffee', 'Tea', 'Artisan Bakery', 'Desserts', 'Breakfast', 'Main Course', 'Beverages'],
      default: 'Coffee',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    prepTimeMinutes: {
      type: Number,
      default: 10,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    recipe: [recipeItemSchema],
    description: {
      type: String,
      default: '',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
