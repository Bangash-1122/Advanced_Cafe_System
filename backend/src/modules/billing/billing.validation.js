import { z } from 'zod';

export const payOrderSchema = z.object({
  body: z.object({
    paymentMethod: z.enum(['CASH', 'CARD', 'DIGITAL']),
  }),
});

export const dayClosingSchema = z.object({
  body: z.object({
    actualCashSubmitted: z.number().min(0),
    notes: z.string().optional(),
  }),
});
