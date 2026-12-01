import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useAlertStore } from '../../store/useAlertStore.js';
import {
  LayoutDashboard,
  UtensilsCrossed,
  BellRing,
  Receipt,
  Boxes,
  BookOpen,
  DollarSign,
  Truck,
  Users,
  BarChart3,
  ShieldCheck,
  LogOut,
  Coffee,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playReadyChime } from '../../hooks/useAudioChime.js';

export function DashboardShell({ children }) {
  const navigate = useNavigate();
  const { user, clearAuth } = useAuthStore();
  const { readyAlerts, soundEnabled, toggleSound } = useAlertStore();

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const navLinks = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, roles: ['OWNER', 'MANAGER'] },
    { to: '/kitchen', label: 'Kitchen KDS', icon: UtensilsCrossed, roles: ['KITCHEN', 'MANAGER', 'OWNER'] },
    { to: '/waiter', label: 'Waiter POS', icon: BellRing, roles: ['WAITER', 'OWNER'], badge: readyAlerts.length },
    { to: '/billing', label: 'Billing & Closing', icon: Receipt, roles: ['CASHIER', 'OWNER'] },
    { to: '/inventory', label: 'Inventory & Stock', icon: Boxes, roles: ['MANAGER', 'OWNER', 'KITCHEN'] },
    { to: '/menu-manage', label: 'Menu & Recipes', icon: BookOpen, roles: ['MANAGER', 'OWNER'] },
    { to: '/expenses', label: 'Expenses Log', icon: DollarSign, roles: ['CASHIER', 'OWNER'] },
    { to: '/vendors', label: 'Vendor Dues', icon: Truck, roles: ['MANAGER', 'OWNER'] },
    { to: '/staff', label: 'Staff & Shifts', icon: Users, roles: ['MANAGER', 'OWNER'] },
    { to: '/reports', label: 'Monthly Reports', icon: BarChart3, roles: ['OWNER'] },
    { to: '/roles', label: 'Role Permissions', icon: ShieldCheck, roles: ['OWNER'] },
  ];

  const allowedLinks = navLinks.filter((l) =>
    user?.role === 'OWNER' ? true : l.roles.includes(user?.role)
  );

  return (
    <div className="flex h-screen bg-surface-dark overflow-hidden text-slate-100 font-sans">
      {/* Sidebar */}
      <aside className="w-64 glass-panel border-r border-slate-800/80 flex flex-col justify-between p-4 z-20">
        <div>
          {/* Brand header */}
          <div className="flex items-center gap-3 px-3 py-3 mb-6 border-b border-slate-800/80">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center shadow-glow-amber">
              <Coffee className="w-5 h-5 text-slate-950 font-bold" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-white tracking-wide">Café Luxe</h1>
              <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-widest">
                Operations v1.0
              </span>
            </div>
          </div>

          {/* Navigation items */}
          <nav className="space-y-1">
            {allowedLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge > 0 && (
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="pt-4 border-t border-slate-800/80">
          <div className="flex items-center justify-between px-2 py-2 mb-2">
            <div>
              <p className="text-xs font-bold text-slate-200">{user?.name || 'Staff'}</p>
              <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                {user?.role || 'WAITER'}
              </span>
            </div>
            <button
              onClick={toggleSound}
              title={soundEnabled ? 'Mute alert chime' : 'Enable alert chime'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
            </button>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="p-6 lg:p-8 max-w-7xl mx-auto w-full">{children}</div>
      </main>
    </div>
  );
}
