import mongoose from 'mongoose';

const rolePermissionSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['OWNER', 'MANAGER', 'CASHIER', 'WAITER', 'KITCHEN'],
      required: true,
      unique: true,
      uppercase: true,
    },
    displayName: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    permissions: [
      {
        type: String,
        enum: [
          'dashboard_overview',
          'floor_map_3d',
          'kitchen_kds',
          'waiter_pos',
          'billing_settlement',
          'day_closing',
          'inventory_view',
          'inventory_restock',
          'menu_manage',
          'expenses_manage',
          'vendors_ledger',
          'staff_attendance',
          'staff_payroll',
          'monthly_reports',
          'role_permissions_admin',
        ],
      },
    ],
  },
  {
    timestamps: true,
  }
);

export const RolePermission = mongoose.model('RolePermission', rolePermissionSchema);
