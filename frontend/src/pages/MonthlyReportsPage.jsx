import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, TrendingUp, DollarSign, Award, PieChart } from 'lucide-react';
import { financeApi } from '../api/finance.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { StatCard } from '../components/shared/StatCard.jsx';

export function MonthlyReportsPage() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);

  const { data: report, isLoading } = useQuery({
    queryKey: ['monthlyReport', year, month],
    queryFn: () => financeApi.getMonthlyReport(year, month),
  });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  return (
    <DashboardShell>
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-amber-400" />
            Monthly Financial & Sales Analytics
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Aggregated gross revenue, categorized cost percentages, and net profits
          </p>
        </div>

        {/* Month & Year Selectors */}
        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
          >
            {monthNames.map((m, idx) => (
              <option key={idx} value={idx + 1}>{m}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
          >
            <option value={2026}>2026</option>
            <option value={2025}>2025</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500">Compiling financial balance sheet...</div>
      ) : (
        <div className="space-y-6">
          {/* Key KPI Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              title="Monthly Gross Sales"
              value={`$${(report?.monthlyRevenue || 0).toFixed(2)}`}
              subtitle={`${report?.ordersCount || 0} completed orders`}
              icon={DollarSign}
              color="amber"
            />
            <StatCard
              title="Total Monthly Expenses"
              value={`$${(report?.totalExpenses || 0).toFixed(2)}`}
              subtitle="All operating categories"
              icon={BarChart3}
              color="rose"
            />
            <StatCard
              title="Net Monthly Profit"
              value={`$${(report?.netMonthlyProfit || 0).toFixed(2)}`}
              subtitle={`Margin: ${
                report?.monthlyRevenue > 0
                  ? ((report?.netMonthlyProfit / report?.monthlyRevenue) * 100).toFixed(1)
                  : '0'
              }%`}
              icon={TrendingUp}
              color="emerald"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top-Selling Items Leaderboard */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800">
              <h3 className="text-base font-extrabold text-white mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                Top-Selling Menu Items
              </h3>
              <div className="space-y-3">
                {report?.topItems?.length > 0 ? (
                  report.topItems.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-amber-500/10 text-amber-400 font-extrabold flex items-center justify-center border border-amber-500/20">
                          #{idx + 1}
                        </span>
                        <div>
                          <h4 className="font-bold text-white">{item.name}</h4>
                          <span className="text-slate-400 text-[10px]">{item.quantity} orders placed</span>
                        </div>
                      </div>
                      <span className="font-extrabold text-amber-400">${item.revenue.toFixed(2)}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 py-8 text-center">No sales data for this month</p>
                )}
              </div>
            </div>

            {/* Expense Category Breakdown */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800">
              <h3 className="text-base font-extrabold text-white mb-4 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-amber-400" />
                Expense Category Percentages
              </h3>
              <div className="space-y-3">
                {report?.expenseBreakdown &&
                  Object.entries(report.expenseBreakdown).map(([cat, val]) => {
                    const total = report.totalExpenses || 1;
                    const percent = Math.round((val / total) * 100);

                    return (
                      <div key={cat} className="space-y-1 text-xs">
                        <div className="flex justify-between font-semibold text-slate-300">
                          <span>{cat}</span>
                          <span className="text-rose-400 font-bold">${val.toFixed(2)} ({percent}%)</span>
                        </div>
                        <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden">
                          <div style={{ width: `${percent}%` }} className="h-full bg-amber-500 rounded-full" />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
