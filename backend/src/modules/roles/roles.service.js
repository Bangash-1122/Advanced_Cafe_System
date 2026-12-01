import { User } from '../../models/User.model.js';
import { Staff } from '../../models/Staff.model.js';
import { RolePermission } from '../../models/RolePermission.model.js';
import { ApiError } from '../../utils/api-error.js';

export const DEFAULT_ROLE_MATRIX = [
  {
    role: 'OWNER',
    displayName: 'Owner / Executive Admin',
    description: 'Complete unrestricted control over financial analytics, P&L, system config, and role administration.',
    permissions: [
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
  {
    role: 'MANAGER',
    displayName: 'Operations Manager',
    description: 'Manages daily café operations: inventory stocks, restocks, staff attendance, menu catalog, and suppliers.',
    permissions: [
      'dashboard_overview',
      'floor_map_3d',
      'kitchen_kds',
      'waiter_pos',
      'inventory_view',
      'inventory_restock',
      'menu_manage',
      'vendors_ledger',
      'staff_attendance',
      'staff_payroll',
    ],
  },
  {
    role: 'KITCHEN',
    displayName: 'Kitchen Staff (Chef)',
    description: 'Dedicated to the live kitchen ticket queue, preparation timers, and inventory levels.',
    permissions: ['kitchen_kds', 'inventory_view'],
  },
  {
    role: 'WAITER',
    displayName: 'Waiter / Service Captain',
    description: 'Mobile/tablet table ordering, live order ready alerts, and marking orders served.',
    permissions: ['waiter_pos', 'floor_map_3d'],
  },
  {
    role: 'CASHIER',
    displayName: 'Cashier / Billing Counter',
    description: 'Table bill settlements (Cash/Card/Digital), logging petty expenses, and end-of-day cash reconciliation.',
    permissions: ['billing_settlement', 'day_closing', 'expenses_manage'],
  },
];

export async function getRolePermissionsMatrix() {
  const existing = await RolePermission.find();
  if (existing.length === 0) {
    await RolePermission.insertMany(DEFAULT_ROLE_MATRIX);
    return DEFAULT_ROLE_MATRIX;
  }
  return existing;
}

export async function updateRolePermissions(role, permissions) {
  const normalizedRole = role.toUpperCase();
  // Owner permissions are immutable to prevent lockout
  if (normalizedRole === 'OWNER') {
    throw ApiError.badRequest('Owner permissions are immutable to prevent system lockout.');
  }

  const updated = await RolePermission.findOneAndUpdate(
    { role: normalizedRole },
    { permissions },
    { new: true, upsert: true }
  );
  return updated;
}

export async function getAllStaffWithRoles() {
  const users = await User.find().select('-passwordHash').sort({ role: 1, name: 1 }).lean();
  const staffRecords = await Staff.find().lean();
  const staffMap = new Map(staffRecords.map((s) => [s.fullName, s]));

  return users.map((u) => {
    const extra = staffMap.get(u.name) || {};
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      phone: u.phone,
      isActive: u.isActive,
      monthlySalary: extra.monthlySalary || 3000,
      shift: extra.shift || 'General Shift',
      createdAt: u.createdAt,
    };
  });
}

export async function updateUserRole(userId, newRole) {
  const normalizedRole = newRole.toUpperCase();
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  // Prevent demoting the last owner
  if (user.role === 'OWNER' && normalizedRole !== 'OWNER') {
    const ownerCount = await User.countDocuments({ role: 'OWNER', isActive: true });
    if (ownerCount <= 1) {
      throw ApiError.badRequest('Cannot change role: System requires at least one active Owner.');
    }
  }

  user.role = normalizedRole;
  await user.save();

  // Also update staff record if linked
  await Staff.findOneAndUpdate({ fullName: user.name }, { role: normalizedRole });

  return user;
}

export async function toggleUserStatus(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  if (user.role === 'OWNER' && user.isActive) {
    const activeOwners = await User.countDocuments({ role: 'OWNER', isActive: true });
    if (activeOwners <= 1) {
      throw ApiError.badRequest('Cannot suspend the primary Owner account.');
    }
  }

  user.isActive = !user.isActive;
  await user.save();
  return user;
}

export async function createStaffMember(data) {
  const normalizedEmail = data.email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw ApiError.conflict('A staff account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(data.password);
  const user = await User.create({
    name: data.name,
    email: normalizedEmail,
    passwordHash,
    role: data.role.toUpperCase(),
    phone: data.phone || '',
    isActive: true,
  });

  await Staff.create({
    user: user._id,
    fullName: data.name,
    role: data.role.toUpperCase(),
    phone: data.phone || '+1 (555) 000-0000',
    shift: data.shift || 'Morning (08:00 - 16:00)',
    monthlySalary: Number(data.monthlySalary) || 3200,
  });

  return user;
}
