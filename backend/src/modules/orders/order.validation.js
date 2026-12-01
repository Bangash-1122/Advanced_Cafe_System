import { z } from 'zod';

export const createOrderSchema = z.object({
  body: z.object({
    tableNumber: z.string().min(1, 'Table number is required'),
    items: z.array(
      z.object({
        menuItemId: z.string(),
        name: z.string(),
        price: z.number().positive(),
        quantity: z.number().int().positive(),
        notes: z.string().optional(),
      })
    ).min(1, 'Order must contain at least 1 item'),
    notes: z.string().optional(),
  }),
});

export const updateOrderStatusSchema = z.object({
  body: z.object({
    status: z.enum(['NEW', 'PREPARING', 'READY', 'SERVED']),
  }),
});
