import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Receipt, CreditCard, Banknote, QrCode, CheckCircle2, History } from 'lucide-react';
import { tablesApi } from '../api/staff.api.js';
import { billingApi } from '../api/billing.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function BillingClosingPage() {
  const queryClient = useQueryClient();
  const [selectedTable, setSelectedTable] = useState(null);
  const [actualCash, setActualCash] = useState('');
  const [activeTab, setActiveTab] = useState('billing'); // 'billing' or 'closing'

  const { data: tables = [] } = useQuery({
    queryKey: ['tables'],
    queryFn: tablesApi.getTables,
    refetchInterval: 5000,
  });

  // Auto-focus first table awaiting payment or occupied
  useEffect(() => {
    if (!selectedTable && tables.length > 0) {
      const priority =
        tables.find((t) => t.status === 'BILLING') ||
        tables.find((t) => t.status === 'OCCUPIED') ||
        tables[0];
      setSelectedTable(priority);
    }
  }, [tables, selectedTable]);

  const { data: tableBilling, isLoading: loadingBilling } = useQuery({
    queryKey: ['tableBilling', selectedTable?.tableNumber],
    queryFn: () => billingApi.getTableBilling(selectedTable.tableNumber),
    enabled: !!selectedTable,
  });

  const { data: todaySummary, refetch: refetchSummary } = useQuery({
    queryKey: ['todaySummary'],
    queryFn: billingApi.getTodaySummary,
  });

  const { data: closingHistory = [] } = useQuery({
    queryKey: ['closingHistory'],
    queryFn: billingApi.getDayClosingsHistory,
  });

  const settlePaymentMutation = useMutation({
    mutationFn: ({ orderId, paymentMethod }) => billingApi.payOrder(orderId, paymentMethod),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tableBilling'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['todaySummary'] });
      toast.success('Bill payment settled successfully');
    },
  });

  const submitClosingMutation = useMutation({
    mutationFn: (payload) => billingApi.submitDayClosing(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['closingHistory'] });
      queryClient.invalidateQueries({ queryKey: ['todaySummary'] });
      toast.success('Day closing submitted & cash reconciled!');
      setActualCash('');
    },
  });

  const handleSettle = (orderId, paymentMethod) => {
    settlePaymentMutation.mutate({ orderId, paymentMethod });
  };

  const handleSubmitClosing = () => {
    if (!actualCash) return toast.error('Enter actual physical cash collected');
    submitClosingMutation.mutate({ actualCashSubmitted: Number(actualCash) });
  };

  return (
    <DashboardShell>
      {/* Top Header & Tabs */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Receipt className="w-6 h-6 text-amber-400" />
            Billing & Day Closing
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Itemized receipt settlement & end-of-day cash drawer reconciliation
          </p>
        </div>
        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1">
          <button
            onClick={() => setActiveTab('billing')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'billing' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Table Bills
          </button>
          <button
            onClick={() => setActiveTab('closing')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'closing' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Day Closing
          </button>
        </div>
      </div>

      {activeTab === 'billing' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Tables with active bills */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide">
              Select Table to Settle
            </h3>
            {tables.map((tbl) => (
              <button
                key={tbl._id}
                onClick={() => setSelectedTable(tbl)}
                className={`w-full p-4 rounded-xl glass-panel border text-left flex items-center justify-between transition-all ${
                  selectedTable?.tableNumber === tbl.tableNumber
                    ? 'border-amber-500 bg-amber-500/10 shadow-glow-amber'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <h4 className="text-base font-black text-white">{tbl.tableNumber}</h4>
                  <Badge variant={tbl.status === 'FREE' ? 'emerald' : 'amber'} size="xs">
                    {tbl.status}
                  </Badge>
                </div>
                <span className="text-xs font-bold text-amber-400">View Bill &rarr;</span>
              </button>
            ))}
          </div>

          {/* Itemized Table Receipt view */}
          <div className="md:col-span-2 glass-panel rounded-2xl p-6 border border-slate-800">
            {selectedTable ? (
              loadingBilling ? (
                <div className="py-20 text-center text-slate-500">Loading table orders...</div>
              ) : tableBilling?.orders?.length > 0 ? (
                <div>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        Bill for Table {tableBilling.table.tableNumber}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {tableBilling.orders.length} unpaid tickets pending
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Total Due</span>
                      <div className="text-2xl font-black text-amber-400">
                        ${tableBilling.totalDue.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* Order items list */}
                  <div className="space-y-3 mb-6">
                    {tableBilling.orders.map((ord) => (
                      <div key={ord._id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                        <div className="flex justify-between text-xs mb-2">
                          <span className="font-bold text-slate-300">#{ord.orderNumber}</span>
                          <span className="font-extrabold text-amber-400">${ord.totalAmount.toFixed(2)}</span>
                        </div>
                        <div className="space-y-1 mb-3 text-xs text-slate-400">
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between">
                              <span>{it.quantity}x {it.name}</span>
                              <span>${(it.price * it.quantity).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                        {/* 1-Click Settlement Modes */}
                        <div className="flex gap-2 pt-2 border-t border-slate-800">
                          <Button
                            onClick={() => handleSettle(ord._id, 'CASH')}
                            size="sm"
                            variant="primary"
                            className="flex-1 font-bold"
                          >
                            <Banknote className="w-3.5 h-3.5 mr-1" /> Cash
                          </Button>
                          <Button
                            onClick={() => handleSettle(ord._id, 'CARD')}
                            size="sm"
                            variant="secondary"
                            className="flex-1 font-bold"
                          >
                            <CreditCard className="w-3.5 h-3.5 mr-1" /> Card
                          </Button>
                          <Button
                            onClick={() => handleSettle(ord._id, 'DIGITAL')}
                            size="sm"
                            variant="emerald"
                            className="flex-1 font-bold"
                          >
                            <QrCode className="w-3.5 h-3.5 mr-1" /> Digital QR
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-20 text-center text-slate-500">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                  <p className="font-bold text-slate-300">Table is fully settled!</p>
                  <p className="text-xs text-slate-500">No active pending balance for {selectedTable.tableNumber}</p>
                </div>
              )
            ) : (
              <div className="py-20 text-center text-slate-500">
                Select a table on the left to inspect and settle its bill
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Day Closing Reconciliation View */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
            <h3 className="text-base font-extrabold text-white pb-3 border-b border-slate-800">
              Today's System Cash Breakdown
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-2 border-b border-slate-800/60">
                <span className="text-slate-400">Total Orders Paid:</span>
                <span className="font-bold text-white">{todaySummary?.totalOrders || 0}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800/60">
                <span className="text-slate-400">Gross Sales Revenue:</span>
                <span className="font-extrabold text-amber-400">${todaySummary?.grossSales?.toFixed(2) || '0.00'}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800/60 pl-3 text-emerald-400">
                <span>&bull; Cash Sales:</span>
                <span className="font-bold">${todaySummary?.paymentBreakdown?.cash?.toFixed(2) || '0.00'}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800/60 pl-3 text-cyan-400">
                <span>&bull; Card Terminal:</span>
                <span className="font-bold">${todaySummary?.paymentBreakdown?.card?.toFixed(2) || '0.00'}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800/60 pl-3 text-purple-400">
                <span>&bull; Digital / QR:</span>
                <span className="font-bold">${todaySummary?.paymentBreakdown?.digital?.toFixed(2) || '0.00'}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800/60 text-rose-400">
                <span>Total Daily Expenses Deducted:</span>
                <span className="font-bold">-${todaySummary?.totalExpenses?.toFixed(2) || '0.00'}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-3">
              <label className="block text-xs font-bold text-slate-300">
                Actual Cash In Register ($):
              </label>
              <input
                type="number"
                placeholder="Enter physical cash counted in drawer..."
                value={actualCash}
                onChange={(e) => setActualCash(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-amber-500"
              />
              <Button onClick={handleSubmitClosing} className="w-full font-bold py-3 shadow-glow-amber">
                Reconcile & Finalize Day Closing
              </Button>
            </div>
          </div>

          {/* Past Closings History */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800">
            <h3 className="text-base font-extrabold text-white pb-3 border-b border-slate-800 mb-4 flex items-center gap-2">
              <History className="w-4 h-4 text-amber-400" />
              Day Closings History
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {closingHistory.map((cl) => (
                <div key={cl._id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                  <div className="flex justify-between font-bold text-white mb-1">
                    <span>{cl.dateKey}</span>
                    <span className="text-amber-400">${cl.grossSales?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Cash Discrepancy:</span>
                    <span className={cl.cashDiscrepancy === 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {cl.cashDiscrepancy >= 0 ? `+$${cl.cashDiscrepancy}` : `-$${Math.abs(cl.cashDiscrepancy)}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
