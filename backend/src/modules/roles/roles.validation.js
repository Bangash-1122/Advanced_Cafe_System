import { z } from 'zod';

export const updateRolePermissionsSchema = z.object({
  body: z.object({
    role: z.enum(['OWNER', 'MANAGER', 'CASHIER', 'WAITER', 'KITCHEN']),
    permissions: z.array(z.string()),
  }),
});

export const changeUserRoleSchema = z.object({
  body: z.object({
    role: z.enum(['OWNER', 'MANAGER', 'CASHIER', 'WAITER', 'KITCHEN']),
  }),
});

export const createStaffUserSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address format'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['OWNER', 'MANAGER', 'CASHIER', 'WAITER', 'KITCHEN']),
    phone: z.string().optional(),
    monthlySalary: z.number().min(0).optional(),
    shift: z.string().optional(),
  }),
});
