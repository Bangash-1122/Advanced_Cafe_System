import { z } from 'zod';

export const createMenuItemSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name is required'),
    category: z.enum(['Coffee', 'Tea', 'Artisan Bakery', 'Desserts', 'Breakfast', 'Main Course', 'Beverages']),
    price: z.number().positive('Price must be greater than 0'),
    prepTimeMinutes: z.number().positive().optional(),
    description: z.string().optional(),
    imageUrl: z.string().optional(),
    isPopular: z.boolean().optional(),
    recipe: z.array(
      z.object({
        ingredientId: z.string(),
        quantity: z.number().positive(),
      })
    ).optional(),
  }),
});

export const updateMenuItemSchema = z.object({
  body: z.object({
    name: z.string().optional(),
    category: z.enum(['Coffee', 'Tea', 'Artisan Bakery', 'Desserts', 'Breakfast', 'Main Course', 'Beverages']).optional(),
    price: z.number().positive().optional(),
    isAvailable: z.boolean().optional(),
    prepTimeMinutes: z.number().positive().optional(),
    description: z.string().optional(),
    imageUrl: z.string().optional(),
    isPopular: z.boolean().optional(),
    recipe: z.array(
      z.object({
        ingredientId: z.string(),
        quantity: z.number().positive(),
      })
    ).optional(),
  }),
});
