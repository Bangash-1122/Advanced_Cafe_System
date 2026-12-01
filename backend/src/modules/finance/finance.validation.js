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
    address: z.string().optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  }),
});

export const payVendorSchema = z.object({
  body: z.object({
    amount: z.number().positive('Payment amount must be positive'),
    method: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE']).optional(),
    note: z.string().optional(),
  }),
});

export const updateDriverLocationSchema = z.object({
  body: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    status: z.enum(['IDLE', 'AT_VENDOR', 'EN_ROUTE', 'DELIVERED']).optional(),
    speedKmh: z.number().min(0).max(200).optional(),
    heading: z.number().min(0).max(360).optional(),
    activeVendorId: z.string().nullable().optional(),
    resetTrail: z.boolean().optional(),
  }),
});
