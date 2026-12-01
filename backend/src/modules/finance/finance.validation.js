import { z } from 'zod';

export const createExpenseSchema = z.object({
  body: z.object({
    title: z.string().min(2, 'Title is required'),
    category: z.enum(['RENT', 'UTILITIES', 'VENDOR', 'KITCHEN', 'SALARY']),
    amount: z.number().positive('Amount must be positive'),
    paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CARD']).optional(),
    vendorId: z.string().optional(),
    expenseDate: z.string().optional(),
  }),
});

export const createVendorSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Vendor name is required'),
    supplyType: z.string().optional(),
    phone: z.string().min(5, 'Valid phone required'),
  }),
});

export const payVendorSchema = z.object({
  body: z.object({
    amount: z.number().positive('Payment amount must be positive'),
    method: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE']).optional(),
    note: z.string().optional(),
  }),
});
