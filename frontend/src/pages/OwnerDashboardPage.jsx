import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  DollarSign,
  TrendingUp,
  Receipt,
  AlertTriangle,
  RefreshCw,
  Box,
} from 'lucide-react';
import { financeApi } from '../api/finance.api.js';
import { tablesApi } from '../api/staff.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { StatCard } from '../components/shared/StatCard.jsx';
import { CafeFloor3D } from '../components/canvas3d/CafeFloor3D.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function OwnerDashboardPage() {
  const [selectedTable, setSelectedTable] = useState(null);

  const { data: analytics, refetch: refetchAnalytics } = useQuery({
    queryKey: ['dashboardAnalytics'],
    queryFn: financeApi.getDashboardAnalytics,
    refetchInterval: 10000,
  });

  const { data: tables = [], refetch: refetchTables } = useQuery({
    queryKey: ['tables'],
    queryFn: tablesApi.getTables,
    refetchInterval: 5000,
  });

  return (
    <DashboardShell>
      {/* Overview Top Header */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <DollarSign className="w-6 h-6 text-amber-400" />
            Executive Dashboard & Realtime Floor
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Live sales revenue, expense margins, and 3D floor map status
          </p>
        </div>
        <button
          onClick={() => {
            refetchAnalytics();
            refetchTables();
          }}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Today's Revenue"
          value={`$${(analytics?.todaySales || 0).toFixed(2)}`}
          subtitle={`${analytics?.ordersCount || 0} completed orders`}
          icon={DollarSign}
          color="amber"
        />
        <StatCard
          title="Today's Expenses"
          value={`$${(analytics?.todayExpense || 0).toFixed(2)}`}
          subtitle="Operating & vendor bills"
          icon={Receipt}
          color="rose"
        />
        <StatCard
          title="Net Daily Profit"
          value={`$${(analytics?.todayProfit || 0).toFixed(2)}`}
          subtitle="Revenue minus expenses"
          icon={TrendingUp}
          color="emerald"
        />
        <StatCard
          title="Stock Alerts"
          value={analytics?.lowStockCount || 0}
          subtitle="Ingredients below reorder level"
          icon={AlertTriangle}
          color={analytics?.lowStockCount > 0 ? 'rose' : 'emerald'}
        />
      </div>

      {/* Interactive 3D Café Floor Map */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-200 tracking-wide uppercase flex items-center gap-2">
            <Box className="w-4 h-4 text-amber-400" />
            Live 3D Café Floor Occupancy
          </h3>
          <span className="text-xs text-slate-400">Total: 12 Tables</span>
        </div>
        <CafeFloor3D tables={tables} onSelectTable={setSelectedTable} />
      </div>

      {/* Hourly Sales Distribution Bar Chart */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 mb-6">
        <h3 className="text-sm font-bold text-slate-200 tracking-wide uppercase mb-4">
          Today's Hourly Sales Velocity
        </h3>
        <div className="flex items-end gap-2 h-40 pt-4 overflow-x-auto">
          {analytics?.hourlyData?.map((item, idx) => {
            const maxSales = Math.max(...(analytics?.hourlyData?.map((d) => d.sales) || [1]), 100);
            const heightPercent = Math.min(100, Math.max(8, (item.sales / maxSales) * 100));

            return (
              <div key={idx} className="flex-1 min-w-[28px] flex flex-col items-center gap-1.5 h-full justify-end group">
                <div
                  style={{ height: `${heightPercent}%` }}
                  className="w-full rounded-t-lg bg-gradient-to-t from-amber-600 to-amber-400 group-hover:brightness-125 transition-all relative"
                >
                  <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-700 px-2 py-0.5 rounded text-[10px] font-bold text-amber-400 pointer-events-none transition-opacity whitespace-nowrap z-20">
                    ${item.sales.toFixed(0)}
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-slate-400">{item.hour}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Table Inspection Modal */}
      <Modal
        isOpen={!!selectedTable}
        onClose={() => setSelectedTable(null)}
        title={`Table Inspection: ${selectedTable?.tableNumber}`}
      >
        <div className="space-y-3 text-xs">
          <div className="flex justify-between py-2 border-b border-slate-800">
            <span className="text-slate-400">Occupancy Status:</span>
            <Badge variant={selectedTable?.status === 'FREE' ? 'emerald' : 'amber'}>
              {selectedTable?.status}
            </Badge>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-800">
            <span className="text-slate-400">Guest Capacity:</span>
            <span className="font-bold text-white">{selectedTable?.capacity} Guests</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-800">
            <span className="text-slate-400">Direct QR Slug:</span>
            <a
              href={`/qr/${selectedTable?.qrSlug}`}
              target="_blank"
              rel="noreferrer"
              className="text-amber-400 font-bold hover:underline"
            >
              /qr/{selectedTable?.qrSlug}
            </a>
          </div>
        </div>
      </Modal>
    </DashboardShell>
  );
}
