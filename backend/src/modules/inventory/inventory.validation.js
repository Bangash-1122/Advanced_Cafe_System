import { z } from 'zod';

export const createIngredientSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name is required'),
    category: z.string().optional(),
    unit: z.enum(['g', 'kg', 'ml', 'L', 'pcs', 'shots', 'slices']),
    currentStock: z.number().min(0),
    reorderLevel: z.number().min(0),
    unitCost: z.number().min(0),
    vendorId: z.string().optional(),
  }),
});

export const restockIngredientSchema = z.object({
  body: z.object({
    quantity: z.number().positive('Restock quantity must be positive'),
    unitCost: z.number().min(0).optional(),
    vendorId: z.string().optional(),
  }),
});
