import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Award,
  PieChart,
  Download,
  Printer,
  CreditCard,
  Ticket,
  Wallet,
} from 'lucide-react';
import { financeApi } from '../api/finance.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { StatCard } from '../components/shared/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function MonthlyReportsPage() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);
  const [trendMode, setTrendMode] = useState('comparison'); // 'comparison' | 'profit'

  const { data: report, isLoading } = useQuery({
    queryKey: ['monthlyReport', year, month],
    queryFn: () => financeApi.getMonthlyReport(year, month),
  });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const dailyTrend = report?.dailyTrend || [];
  const activeDays = useMemo(() => {
    const nonZero = dailyTrend.filter((d) => d.revenue > 0 || d.expenses > 0);
    return nonZero.length >= 6 ? dailyTrend : dailyTrend.slice(0, Math.max(15, new Date().getDate()));
  }, [dailyTrend]);

  const maxTrendVal = useMemo(() => {
    if (trendMode === 'profit') {
      return Math.max(...activeDays.map((d) => Math.abs(d.profit)), 100);
    }
    return Math.max(...activeDays.map((d) => Math.max(d.revenue, d.expenses)), 100);
  }, [activeDays, trendMode]);

  const handleExportCsv = () => {
    if (!report) return;
    const rows = [
      ['Metric', 'Value'],
      ['Period', `${monthNames[month - 1]} ${year}`],
      ['Gross Revenue', report.monthlyRevenue.toFixed(2)],
      ['Total Expenses', report.totalExpenses.toFixed(2)],
      ['Net Profit', report.netMonthlyProfit.toFixed(2)],
      ['Profit Margin (%)', `${report.profitMarginPercent || 0}%`],
      ['Paid Orders', report.ordersCount],
      ['Average Order Value', (report.averageOrderValue || 0).toFixed(2)],
      [],
      ['Day', 'Revenue', 'Expenses', 'Net Profit', 'Orders'],
      ...(report.dailyTrend || []).map((d) => [d.day, d.revenue, d.expenses, d.profit, d.orders]),
    ];

    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cafe-monthly-finance-${year}-${String(month).padStart(2, '0')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const netProfit = report?.netMonthlyProfit || 0;
  const isProfitable = netProfit >= 0;
  const topItemMaxRev = Math.max(...(report?.topItems?.map((i) => i.revenue) || [1]), 1);
  const paymentTotal = Object.values(report?.paymentMethodBreakdown || {}).reduce((s, v) => s + v, 0) || 1;

  return (
    <DashboardShell>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-amber-400" />
            Monthly Finance & Profit Analytics
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Comprehensive P&amp;L statement, daily profit trajectory, expense ratios, and payment channels
          </p>
        </div>

        {/* Selectors & Export Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
          >
            {monthNames.map((m, idx) => (
              <option key={idx} value={idx + 1}>{m}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
          >
            <option value={2026}>2026</option>
            <option value={2025}>2025</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-glow-amber transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Print P&amp;L
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-xs">Compiling monthly financial balance sheet...</div>
      ) : (
        <div className="space-y-6">
          {/* 4 Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Monthly Gross Sales"
              value={`$${(report?.monthlyRevenue || 0).toFixed(2)}`}
              subtitle={`${report?.ordersCount || 0} settled orders`}
              icon={DollarSign}
              color="amber"
            />
            <StatCard
              title="Operating Expenses"
              value={`$${(report?.totalExpenses || 0).toFixed(2)}`}
              subtitle="Rent, utilities, vendors, salaries"
              icon={Wallet}
              color="rose"
            />
            <StatCard
              title={isProfitable ? 'Net Monthly Profit' : 'Net Monthly Loss'}
              value={`${isProfitable ? '' : '-'}$${Math.abs(netProfit).toFixed(2)}`}
              subtitle={`Profit margin: ${report?.profitMarginPercent ?? 0}%`}
              icon={isProfitable ? TrendingUp : TrendingDown}
              color={isProfitable ? 'emerald' : 'rose'}
            />
            <StatCard
              title="Average Order Value"
              value={`$${(report?.averageOrderValue || 0).toFixed(2)}`}
              subtitle="Mean paid guest ticket"
              icon={Ticket}
              color="cyan"
            />
          </div>

          {/* Interactive Daily Financial Trajectory Chart */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Daily Financial Performance ({monthNames[month - 1]} {year})
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {trendMode === 'comparison'
                    ? 'Daily gross sales (amber) compared against expenses (rose)'
                    : 'Daily net profit/loss contribution across the month'}
                </p>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setTrendMode('comparison')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    trendMode === 'comparison'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sales vs Expenses
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode('profit')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    trendMode === 'profit'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Net Profit
                </button>
              </div>
            </div>

            <div className="flex items-end gap-1.5 h-48 pt-6 overflow-x-auto pb-1">
              {activeDays.map((d) => {
                const revPct = d.revenue > 0 ? Math.max(8, Math.min(100, (d.revenue / maxTrendVal) * 100)) : 3;
                const expPct = d.expenses > 0 ? Math.max(8, Math.min(100, (d.expenses / maxTrendVal) * 100)) : 3;
                const profPct =
                  d.profit !== 0 ? Math.max(10, Math.min(100, (Math.abs(d.profit) / maxTrendVal) * 100)) : 4;

                return (
                  <div
                    key={d.day}
                    className="flex-1 min-w-[20px] h-full flex flex-col items-center justify-end gap-1.5 group relative"
                  >
                    {/* Hover Tooltip */}
                    <div className="opacity-0 group-hover:opacity-100 absolute -top-2 left-1/2 -translate-x-1/2 bg-slate-950 border border-slate-700 px-2.5 py-1.5 rounded-xl text-[10px] text-white pointer-events-none transition-opacity whitespace-nowrap z-20 shadow-2xl">
                      <div className="font-bold text-amber-400 mb-0.5">Day {d.day}</div>
                      <div>Sales: ${d.revenue.toFixed(2)}</div>
                      <div>Expenses: ${d.expenses.toFixed(2)}</div>
                      <div className={d.profit >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                        Net: ${d.profit.toFixed(2)}
                      </div>
                    </div>

                    {trendMode === 'comparison' ? (
                      <div className="w-full h-full flex items-end justify-center gap-0.5">
                        <div
                          style={{ height: `${revPct}%` }}
                          className={`w-1/2 rounded-t ${
                            d.revenue > 0 ? 'bg-amber-400 group-hover:brightness-125' : 'bg-slate-800/60'
                          } transition-all`}
                        />
                        <div
                          style={{ height: `${expPct}%` }}
                          className={`w-1/2 rounded-t ${
                            d.expenses > 0 ? 'bg-rose-500/80 group-hover:brightness-125' : 'bg-slate-800/40'
                          } transition-all`}
                        />
                      </div>
                    ) : (
                      <div
                        style={{ height: `${profPct}%` }}
                        className={`w-full rounded-t transition-all ${
                          d.profit > 0
                            ? 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                            : d.profit < 0
                            ? 'bg-gradient-to-t from-rose-700 to-rose-400'
                            : 'bg-slate-800/50'
                        }`}
                      />
                    )}
                    <span className="text-[10px] font-semibold text-slate-500">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3-Panel Analytics Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 1. Top-Selling Menu Items */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800/80">
              <h3 className="text-base font-extrabold text-white mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                Top-Selling Menu Items
              </h3>
              <div className="space-y-3">
                {report?.topItems?.length > 0 ? (
                  report.topItems.map((item, idx) => {
                    const widthPct = Math.round((item.revenue / topItemMaxRev) * 100);
                    return (
                      <div key={idx} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-amber-500/15 text-amber-400 font-extrabold flex items-center justify-center border border-amber-500/25 shrink-0">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <h4 className="font-bold text-white truncate">{item.name}</h4>
                              <span className="text-slate-400 text-[10px]">{item.quantity} units sold</span>
                            </div>
                          </div>
                          <span className="font-extrabold text-amber-400 shrink-0">
                            ${item.revenue.toFixed(2)}
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div style={{ width: `${widthPct}%` }} className="h-full bg-amber-400 rounded-full" />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-500 py-8 text-center">No settled sales data for this month</p>
                )}
              </div>
            </div>

            {/* 2. Expense Category Breakdown */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800/80">
              <h3 className="text-base font-extrabold text-white mb-4 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-amber-400" />
                Expense Breakdown
              </h3>
              <div className="space-y-4">
                {report?.expenseBreakdown &&
                  Object.entries(report.expenseBreakdown).map(([cat, val]) => {
                    const total = report.totalExpenses || 1;
                    const percent = Math.round((val / total) * 100);
                    return (
                      <div key={cat} className="space-y-1.5 text-xs">
                        <div className="flex justify-between font-semibold text-slate-300">
                          <span>{cat}</span>
                          <span className="text-rose-400 font-bold">
                            ${val.toFixed(2)} ({percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800">
                          <div
                            style={{ width: `${percent}%` }}
                            className="h-full bg-gradient-to-r from-rose-500 to-amber-500 rounded-full transition-all"
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* 3. Payment Channels & Vendor Dues Summary */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex flex-col justify-between space-y-5">
              <div>
                <h3 className="text-base font-extrabold text-white mb-4 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-amber-400" />
                  Payment Channels
                </h3>
                <div className="space-y-3 text-xs">
                  {['CASH', 'CARD', 'DIGITAL'].map((method) => {
                    const amount = report?.paymentMethodBreakdown?.[method] || 0;
                    const pct = Math.round((amount / paymentTotal) * 100);
                    return (
                      <div key={method} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                        <div className="flex justify-between mb-1.5">
                          <span className="font-bold text-slate-200">{method}</span>
                          <span className="font-black text-emerald-400">
                            ${amount.toFixed(2)} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div style={{ width: `${pct}%` }} className="h-full bg-emerald-400 rounded-full" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Supplier Payables Snapshot */}
              <div className="pt-4 border-t border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase text-slate-400">Vendor Payables</span>
                  <Badge variant="amber" size="xs">
                    {report?.vendorsSummary?.length || 0} Suppliers
                  </Badge>
                </div>
                <div className="space-y-1.5 text-xs">
                  {(report?.vendorsSummary || []).slice(0, 3).map((v) => (
                    <div key={v._id} className="flex justify-between text-slate-300">
                      <span className="truncate pr-2">{v.name}</span>
                      <span className={v.balanceDue > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                        {v.balanceDue > 0 ? `$${v.balanceDue.toFixed(2)} due` : 'Cleared'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
