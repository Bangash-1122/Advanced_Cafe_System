import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  DollarSign,
  TrendingUp,
  Receipt,
  Ticket,
  RefreshCw,
  Box,
  LayoutGrid,
  ChefHat,
  AlertTriangle,
  BarChart2,
  CreditCard,
  Users,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { financeApi } from '../api/finance.api.js';
import { tablesApi } from '../api/staff.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { StatCard } from '../components/shared/StatCard.jsx';
import { CafeFloor3D } from '../components/canvas3d/CafeFloor3D.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function OwnerDashboardPage() {
  const navigate = useNavigate();
  const [selectedTable, setSelectedTable] = useState(null);
  const [floorView, setFloorView] = useState('tables'); // 'tables' | '3d'
  const [tableFilter, setTableFilter] = useState('ALL'); // 'ALL' | 'FREE' | 'OCCUPIED' | 'BILLING'
  const [chartMetric, setChartMetric] = useState('sales'); // 'sales' | 'orders'

  const { data: analytics, refetch: refetchAnalytics, isFetching: fetchingAnalytics } = useQuery({
    queryKey: ['dashboardAnalytics'],
    queryFn: financeApi.getDashboardAnalytics,
    refetchInterval: 10000,
  });

  const { data: tables = [], refetch: refetchTables } = useQuery({
    queryKey: ['tables'],
    queryFn: tablesApi.getTables,
    refetchInterval: 5000,
  });

  const tableCounts = useMemo(() => {
    const counts = { ALL: tables.length, FREE: 0, OCCUPIED: 0, BILLING: 0 };
    for (const t of tables) {
      if (counts[t.status] !== undefined) counts[t.status] += 1;
    }
    return counts;
  }, [tables]);

  const filteredTables = useMemo(() => {
    if (tableFilter === 'ALL') return tables;
    return tables.filter((t) => t.status === tableFilter);
  }, [tables, tableFilter]);

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const hourlyData = analytics?.hourlyData || [];
  const maxHourlyValue = useMemo(() => {
    if (chartMetric === 'sales') {
      return Math.max(...hourlyData.map((d) => d.sales), 50);
    }
    return Math.max(...hourlyData.map((d) => d.orders), 4);
  }, [hourlyData, chartMetric]);

  const occupancyPercent = analytics?.floorOccupancyPercent ?? (
    tables.length > 0
      ? Math.round(((tableCounts.OCCUPIED + tableCounts.BILLING) / tables.length) * 100)
      : 0
  );

  const openBillingTables =
    analytics?.openBillingTables || tables.filter((t) => t.status === 'BILLING').map((t) => t.tableNumber);

  return (
    <DashboardShell>
      {/* Overview Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
            {formattedDate}
          </p>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5 mt-0.5">
            <DollarSign className="w-6 h-6 text-amber-400" />
            Executive Dashboard & Realtime Floor
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Live revenue velocity, dining room status, shift telemetry, and 3D floor view
          </p>
        </div>

        <button
          onClick={() => {
            refetchAnalytics();
            refetchTables();
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-xs font-semibold text-slate-200 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${fetchingAnalytics ? 'animate-spin text-amber-400' : ''}`} />
          Refresh
        </button>
      </div>

      {/* 4 KPI Stat Cards (Revenue, Expenses, Net Daily Profit, Average Ticket) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Today's Revenue"
          value={`$${(analytics?.todaySales || 0).toFixed(2)}`}
          subtitle={`${analytics?.ordersCount || 0} paid orders`}
          icon={DollarSign}
          color="amber"
        />
        <StatCard
          title="Today's Expenses"
          value={`$${(analytics?.todayExpense || 0).toFixed(2)}`}
          subtitle="Recorded today"
          icon={Receipt}
          color="rose"
        />
        <StatCard
          title="Net Daily Profit"
          value={`$${(analytics?.todayProfit || 0).toFixed(2)}`}
          subtitle="Revenue less expenses"
          icon={TrendingUp}
          color={(analytics?.todayProfit || 0) >= 0 ? 'emerald' : 'rose'}
        />
        <StatCard
          title="Average Ticket"
          value={`$${(analytics?.averageTicket || 0).toFixed(2)}`}
          subtitle="Per paid order"
          icon={Ticket}
          color="cyan"
        />
      </div>

      {/* Main 2-Column Workspace: Dining Room Overview + Shift Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Left 2/3: Dining Room / Table Overview */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-5 border border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-extrabold text-white tracking-wide uppercase">
                Dining Room / Table Overview
              </h3>
            </div>

            {/* Tables / 3D Floor Toggle */}
            <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                type="button"
                onClick={() => setFloorView('tables')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  floorView === 'tables'
                    ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Tables
              </button>
              <button
                type="button"
                onClick={() => setFloorView('3d')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  floorView === '3d'
                    ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                3D Floor
              </button>
            </div>
          </div>

          {floorView === 'tables' ? (
            <>
              {/* Table Status Filter Pills */}
              <div className="flex flex-wrap gap-2 mb-4">
                {[
                  { key: 'ALL', label: `All (${tableCounts.ALL})`, activeClass: 'bg-amber-500 text-slate-950' },
                  { key: 'FREE', label: `Free (${tableCounts.FREE})`, activeClass: 'bg-emerald-500 text-slate-950' },
                  { key: 'OCCUPIED', label: `Occupied (${tableCounts.OCCUPIED})`, activeClass: 'bg-amber-500 text-slate-950' },
                  { key: 'BILLING', label: `Billing (${tableCounts.BILLING})`, activeClass: 'bg-rose-500 text-white' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setTableFilter(f.key)}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                      tableFilter === f.key
                        ? `${f.activeClass} border-transparent`
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Table Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filteredTables.map((table) => {
                  const isOccupied = table.status === 'OCCUPIED';
                  const isBilling = table.status === 'BILLING';
                  const seated = isOccupied || isBilling ? table.capacity : 0;

                  return (
                    <button
                      key={table._id}
                      type="button"
                      onClick={() => setSelectedTable(table)}
                      className={`p-3.5 rounded-xl border text-left transition-all glass-card-hover ${
                        isOccupied
                          ? 'bg-amber-500/10 border-amber-500/35'
                          : isBilling
                          ? 'bg-rose-500/10 border-rose-500/35'
                          : 'bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-base font-black text-white">{table.tableNumber}</span>
                        <Badge
                          variant={isOccupied ? 'amber' : isBilling ? 'rose' : 'emerald'}
                          size="xs"
                        >
                          {table.status}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" /> {table.capacity} seats
                        </span>
                        <span className="font-bold text-slate-300">
                          {seated}/{table.capacity}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <CafeFloor3D tables={tables} onSelectTable={setSelectedTable} />
          )}
        </div>

        {/* Right 1/3: Shift Activity Panel */}
        <div className="glass-panel rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-white tracking-wide uppercase mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-amber-400" />
              Shift Activity
            </h3>

            <div className="space-y-3">
              {/* Kitchen Queue */}
              <button
                type="button"
                onClick={() => navigate('/kitchen')}
                className="w-full p-3.5 rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 flex items-center justify-between transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    <ChefHat className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Kitchen Queue</p>
                    <p className="text-[11px] text-slate-400">
                      {analytics?.totalActiveOrders || 0} active orders
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              {/* Stock Alerts */}
              <button
                type="button"
                onClick={() => navigate('/inventory')}
                className="w-full p-3.5 rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 flex items-center justify-between transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg border ${
                      (analytics?.lowStockCount || 0) > 0
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Stock Alerts</p>
                    <p className="text-[11px] text-slate-400">
                      {analytics?.lowStockCount || 0} ingredients below reorder
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              {/* Floor Occupancy */}
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                      <Users className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-bold text-white">Floor Occupancy</p>
                  </div>
                  <span className="text-sm font-black text-amber-400">{occupancyPercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    style={{ width: `${occupancyPercent}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-500"
                  />
                </div>
              </div>

              {/* Open Billing */}
              <button
                type="button"
                onClick={() => navigate('/billing')}
                className="w-full p-3.5 rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 flex items-center justify-between transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Open Billing</p>
                    <p className="text-[11px] text-slate-400">
                      {openBillingTables.length} table{openBillingTables.length === 1 ? '' : 's'}
                      {openBillingTables.length > 0 ? ` (${openBillingTables.join(', ')})` : ''}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>Auto-sync via Socket.IO</span>
            <span className="text-emerald-400 font-semibold">Live</span>
          </div>
        </div>
      </div>

      {/* Bottom Full-Width: Hourly Performance Chart (Sales vs Orders Toggle) */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-sm font-extrabold text-white tracking-wide uppercase">
              Today&apos;s Hourly Performance
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {chartMetric === 'sales' ? 'Gross sales revenue ($)' : 'Paid order volume'} from 08:00 to 22:00
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setChartMetric('sales')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                chartMetric === 'sales'
                  ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sales ($)
            </button>
            <button
              type="button"
              onClick={() => setChartMetric('orders')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                chartMetric === 'orders'
                  ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Orders
            </button>
          </div>
        </div>

        <div className="flex items-end gap-2.5 h-48 pt-6 overflow-x-auto pb-1">
          {hourlyData.map((item, idx) => {
            const val = chartMetric === 'sales' ? item.sales : item.orders;
            const heightPercent = val > 0 ? Math.min(100, Math.max(10, (val / maxHourlyValue) * 100)) : 5;

            return (
              <div
                key={idx}
                className="flex-1 min-w-[36px] flex flex-col items-center gap-2 h-full justify-end group"
              >
                <span className="text-[10px] font-bold text-slate-400 group-hover:text-amber-400 transition-colors">
                  {val > 0 ? (chartMetric === 'sales' ? `$${val.toFixed(0)}` : val) : ''}
                </span>
                <div
                  style={{ height: `${heightPercent}%` }}
                  className={`w-full rounded-t-lg transition-all relative ${
                    val > 0
                      ? chartMetric === 'sales'
                        ? 'bg-gradient-to-t from-amber-600 to-amber-400 group-hover:brightness-125'
                        : 'bg-gradient-to-t from-emerald-600 to-emerald-400 group-hover:brightness-125'
                      : 'bg-slate-800/60'
                  }`}
                >
                  <div className="opacity-0 group-hover:opacity-100 absolute -top-9 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-bold text-white pointer-events-none transition-opacity whitespace-nowrap z-20 shadow-xl">
                    {item.hour}: ${item.sales.toFixed(2)} ({item.orders} orders)
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-slate-500">{item.hour}</span>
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
            <Badge
              variant={
                selectedTable?.status === 'FREE'
                  ? 'emerald'
                  : selectedTable?.status === 'BILLING'
                  ? 'rose'
                  : 'amber'
              }
            >
              {selectedTable?.status}
            </Badge>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-800">
            <span className="text-slate-400">Guest Capacity:</span>
            <span className="font-bold text-white">{selectedTable?.capacity} Guests</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-800">
            <span className="text-slate-400">Direct QR Menu Link:</span>
            <a
              href={`/qr/${selectedTable?.qrSlug}`}
              target="_blank"
              rel="noreferrer"
              className="text-amber-400 font-bold hover:underline inline-flex items-center gap-1"
            >
              /qr/{selectedTable?.qrSlug}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </Modal>
    </DashboardShell>
  );
}
