import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  Lock,
  Plus,
  KeyRound,
  CheckCircle2,
  XCircle,
  Search,
  Sparkles,
  Sliders,
  AlertTriangle,
} from 'lucide-react';
import { rolesApi } from '../api/roles.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Badge } from '../components/ui/Badge.jsx';

const ROLES = [
  { key: 'OWNER', label: 'Owner', badge: 'amber', desc: 'Full System Superadmin' },
  { key: 'MANAGER', label: 'Manager', badge: 'purple', desc: 'Operations & Inventory' },
  { key: 'KITCHEN', label: 'Kitchen', badge: 'cyan', desc: 'Live Display System' },
  { key: 'WAITER', label: 'Waiter', badge: 'emerald', desc: 'POS & Ready Alerts' },
  { key: 'CASHIER', label: 'Cashier', badge: 'rose', desc: 'Billing & Day Closing' },
];

const PERMISSIONS = [
  { key: 'dashboard_overview', label: 'Dashboard & Analytics', group: 'Analytics' },
  { key: 'floor_map_3d', label: '3D Floor & Occupancy', group: 'Analytics' },
  { key: 'monthly_reports', label: 'Monthly Financial P&L', group: 'Analytics' },
  { key: 'kitchen_kds', label: 'Kitchen Display Queue', group: 'Kitchen & POS' },
  { key: 'waiter_pos', label: 'Waiter POS & Sound Alert', group: 'Kitchen & POS' },
  { key: 'billing_settlement', label: 'Table Bill Settlement', group: 'Finance' },
  { key: 'day_closing', label: 'End-of-Day Cash Closing', group: 'Finance' },
  { key: 'expenses_manage', label: 'Daily Expense Ledger', group: 'Finance' },
  { key: 'vendors_ledger', label: 'Vendor & Baaki Dues', group: 'Finance' },
  { key: 'inventory_view', label: 'View Stock Inventory', group: 'Inventory' },
  { key: 'inventory_restock', label: 'Restock Raw Materials', group: 'Inventory' },
  { key: 'menu_manage', label: 'Menu & Recipe Config', group: 'Inventory' },
  { key: 'staff_attendance', label: 'Staff Attendance', group: 'Staff' },
  { key: 'staff_payroll', label: 'Salary & Advances', group: 'Staff' },
  { key: 'role_permissions_admin', label: 'RBAC Access Governance', group: 'Security' },
];

export function RolePermissionsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('matrix');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);

  // Form State for Adding Staff
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'WAITER',
    phone: '',
    monthlySalary: '3000',
    shift: 'General Shift (09:00 - 17:00)',
  });

  // Fetch Matrix & Staff
  const { data: matrix = [], isLoading: isMatrixLoading } = useQuery({
    queryKey: ['roles-matrix'],
    queryFn: rolesApi.getMatrix,
  });

  const { data: staffList = [], isLoading: isStaffLoading } = useQuery({
    queryKey: ['roles-staff'],
    queryFn: rolesApi.getStaff,
  });

  // Mutations
  const updateMatrixMutation = useMutation({
    mutationFn: ({ role, permissions }) => rolesApi.updateMatrix(role, permissions),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['roles-matrix'] });
      toast.success(`Permissions updated for role ${variables.role}`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update permissions');
    },
  });

  const changeRoleMutation = useMutation({
    mutationFn: ({ id, role }) => rolesApi.changeRole(id, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles-staff'] });
      toast.success('Staff role updated successfully');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update role');
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (id) => rolesApi.toggleStatus(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['roles-staff'] });
      toast.success(res.message || 'Staff status toggled');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Action prohibited');
    },
  });

  const createStaffMutation = useMutation({
    mutationFn: (payload) => rolesApi.createStaff(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles-staff'] });
      setIsAddStaffOpen(false);
      setFormData({
        name: '',
        email: '',
        password: '',
        role: 'WAITER',
        phone: '',
        monthlySalary: '3000',
        shift: 'General Shift (09:00 - 17:00)',
      });
      toast.success('New staff account initialized');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Could not create account');
    },
  });

  const handleTogglePermission = (roleKey, permKey) => {
    if (roleKey === 'OWNER') {
      toast.info('Owner permissions are immutable to prevent administrative lockout.');
      return;
    }

    const currentEntry = matrix.find((m) => m.role === roleKey);
    const existingPerms = currentEntry ? [...currentEntry.permissions] : [];
    const hasPerm = existingPerms.includes(permKey);

    const updatedPerms = hasPerm
      ? existingPerms.filter((p) => p !== permKey)
      : [...existingPerms, permKey];

    updateMatrixMutation.mutate({ role: roleKey, permissions: updatedPerms });
  };

  const handleCreateStaffSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      toast.error('Please fill all required fields');
      return;
    }
    createStaffMutation.mutate({
      ...formData,
      monthlySalary: Number(formData.monthlySalary) || 3000,
    });
  };

  const filteredStaff = staffList.filter((s) => {
    const matchesQuery =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || s.role === roleFilter;
    return matchesQuery && matchesRole;
  });

  return (
    <DashboardShell>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 glass-panel rounded-2xl border border-slate-800 shadow-glass relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-glow-amber">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-white">Role & Permission Governance</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Owner Protected
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage granular system permissions for all 5 operational roles and assign staff accounts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex bg-slate-900/90 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setActiveTab('matrix')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                  activeTab === 'matrix'
                    ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                Permissions Matrix
              </button>
              <button
                onClick={() => setActiveTab('staff')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                  activeTab === 'staff'
                    ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Staff Role Control
              </button>
            </div>
            <Button
              onClick={() => setIsAddStaffOpen(true)}
              className="flex items-center gap-1.5 text-xs font-bold"
            >
              <Plus className="w-4 h-4" /> Add Staff
            </Button>
          </div>
        </div>

        {/* Tab 1: Permissions Matrix */}
        {activeTab === 'matrix' && (
          <div className="space-y-4">
            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-amber-400" />
                    Granular Access Matrix
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Toggle system capabilities per role in real-time. Changes apply instantly across the platform.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Total Enforced Capabilities:</span>
                  <Badge variant="amber">{PERMISSIONS.length}</Badge>
                </div>
              </div>

              {isMatrixLoading ? (
                <div className="py-12 text-center text-xs text-slate-500">Loading access matrix...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-4 min-w-[200px]">System Capability</th>
                        <th className="py-3 px-3 min-w-[110px]">Group</th>
                        {ROLES.map((r) => (
                          <th key={r.key} className="py-3 px-4 text-center min-w-[110px]">
                            <Badge variant={r.badge} size="xs">
                              {r.label}
                            </Badge>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-xs">
                      {PERMISSIONS.map((perm) => (
                        <tr key={perm.key} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 px-4 font-semibold text-slate-200">
                            {perm.label}
                            <span className="block text-[10px] text-slate-500 font-mono font-normal">
                              {perm.key}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-semibold">
                              {perm.group}
                            </span>
                          </td>
                          {ROLES.map((role) => {
                            const roleMatrixEntry = matrix.find((m) => m.role === role.key);
                            const isAllowed =
                              role.key === 'OWNER'
                                ? true
                                : roleMatrixEntry?.permissions?.includes(perm.key);

                            return (
                              <td key={role.key} className="py-3 px-4 text-center">
                                <button
                                  onClick={() => handleTogglePermission(role.key, perm.key)}
                                  disabled={role.key === 'OWNER'}
                                  title={
                                    role.key === 'OWNER'
                                      ? 'Owner permission is permanent'
                                      : `Toggle ${perm.label} for ${role.label}`
                                  }
                                  className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-all ${
                                    isAllowed
                                      ? role.key === 'OWNER'
                                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 cursor-default'
                                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 hover:scale-105'
                                      : 'bg-slate-800/80 text-slate-600 border border-slate-700/60 hover:text-slate-400 hover:border-slate-600'
                                  }`}
                                >
                                  {isAllowed ? (
                                    role.key === 'OWNER' ? (
                                      <Lock className="w-3.5 h-3.5" />
                                    ) : (
                                      <CheckCircle2 className="w-4 h-4" />
                                    )
                                  ) : (
                                    <XCircle className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Staff Role Control */}
        {activeTab === 'staff' && (
          <div className="space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 glass-panel p-4 rounded-2xl border border-slate-800">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search staff by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs text-slate-400 whitespace-nowrap">Filter Role:</span>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="ALL">All Roles</option>
                  <option value="OWNER">Owner</option>
                  <option value="MANAGER">Manager</option>
                  <option value="CASHIER">Cashier</option>
                  <option value="WAITER">Waiter</option>
                  <option value="KITCHEN">Kitchen</option>
                </select>
              </div>
            </div>

            {/* Staff List Table */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 overflow-x-auto">
              {isStaffLoading ? (
                <div className="py-12 text-center text-xs text-slate-500">Loading staff accounts...</div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-4">Staff Member</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Assigned Role</th>
                      <th className="py-3 px-4">Change Role</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {filteredStaff.map((staff) => {
                      const roleConfig = ROLES.find((r) => r.key === staff.role) || ROLES[3];
                      const isOwnerAccount = staff.role === 'OWNER';

                      return (
                        <tr key={staff._id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-bold text-slate-100">{staff.name}</p>
                            <p className="text-[11px] text-slate-400">{staff.email}</p>
                          </td>
                          <td className="py-3 px-4 text-slate-400">
                            <p>{staff.phone || '—'}</p>
                            <span className="text-[10px] text-slate-500">{staff.shift}</span>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={roleConfig.badge}>{roleConfig.label}</Badge>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={staff.role}
                              onChange={(e) =>
                                changeRoleMutation.mutate({ id: staff._id, role: e.target.value })
                              }
                              disabled={isOwnerAccount && filteredStaff.filter((s) => s.role === 'OWNER').length <= 1}
                              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-medium"
                            >
                              <option value="OWNER">Owner</option>
                              <option value="MANAGER">Manager</option>
                              <option value="CASHIER">Cashier</option>
                              <option value="WAITER">Waiter</option>
                              <option value="KITCHEN">Kitchen</option>
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                staff.isActive
                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  staff.isActive ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                                }`}
                              />
                              {staff.isActive ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => toggleStatusMutation.mutate(staff._id)}
                              disabled={isOwnerAccount}
                              title={
                                isOwnerAccount
                                  ? 'Primary owner account cannot be suspended'
                                  : staff.isActive
                                  ? 'Suspend Account'
                                  : 'Reactivate Account'
                              }
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-all ${
                                isOwnerAccount
                                  ? 'opacity-40 cursor-not-allowed border-slate-800 text-slate-600'
                                  : staff.isActive
                                  ? 'text-rose-400 hover:bg-rose-500/10 border-rose-500/30'
                                  : 'text-emerald-400 hover:bg-emerald-500/10 border-emerald-500/30'
                              }`}
                            >
                              {staff.isActive ? 'Suspend' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Modal: Add Staff Member */}
        <Modal
          isOpen={isAddStaffOpen}
          onClose={() => setIsAddStaffOpen(false)}
          title="Create New Staff Account"
        >
          <form onSubmit={handleCreateStaffSubmit} className="space-y-4">
            <Input
              label="Full Name"
              required
              placeholder="e.g. Michael Scott"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />

            <Input
              label="Email Address"
              type="email"
              required
              placeholder="e.g. staff@cafe.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />

            <Input
              label="Account Password"
              type="password"
              required
              placeholder="Minimum 6 characters"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Assign Role"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="WAITER">Waiter (Service POS)</option>
                <option value="KITCHEN">Kitchen (KDS & Prep)</option>
                <option value="CASHIER">Cashier (Billing & Cash)</option>
                <option value="MANAGER">Manager (Operations)</option>
                <option value="OWNER">Owner (Executive)</option>
              </Select>

              <Input
                label="Phone Contact"
                placeholder="+1 (555) 000-0000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Monthly Salary ($)"
                type="number"
                placeholder="3000"
                value={formData.monthlySalary}
                onChange={(e) => setFormData({ ...formData, monthlySalary: e.target.value })}
              />

              <Select
                label="Assigned Shift"
                value={formData.shift}
                onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
              >
                <option value="Morning (08:00 - 16:00)">Morning (08:00 - 16:00)</option>
                <option value="Evening (16:00 - 00:00)">Evening (16:00 - 00:00)</option>
                <option value="Night (00:00 - 08:00)">Night (00:00 - 08:00)</option>
                <option value="General Shift (09:00 - 17:00)">General Shift (09:00 - 17:00)</option>
              </Select>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsAddStaffOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <Button type="submit" disabled={createStaffMutation.isPending}>
                {createStaffMutation.isPending ? 'Creating Account...' : 'Initialize Staff Account'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardShell>
  );
}
