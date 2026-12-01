import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { UtensilsCrossed, RefreshCw, Flame, Clock, CheckCircle2 } from 'lucide-react';
import { ordersApi } from '../api/orders.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { KdsTicketCard } from '../components/orders/KdsTicketCard.jsx';

export function KitchenKdsPage() {
  const queryClient = useQueryClient();
  const [laneFilter, setLaneFilter] = useState('ACTIVE'); // 'ACTIVE' | 'NEW' | 'PREPARING' | 'READY'

  const { data: activeTickets = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['kdsTickets'],
    queryFn: ordersApi.getKdsOrders,
    refetchInterval: 5000,
  });

  const { data: readyTickets = [] } = useQuery({
    queryKey: ['readyOrders'],
    queryFn: () => ordersApi.getAllOrders({ status: 'READY' }),
    refetchInterval: 6000,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ orderId, status }) => ordersApi.updateStatus(orderId, status),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['kdsTickets'] });
      queryClient.invalidateQueries({ queryKey: ['readyOrders'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      toast.success(`Order marked as ${vars.status}`);
    },
  });

  const counts = useMemo(() => {
    const newCount = activeTickets.filter((o) => o.status === 'NEW').length;
    const prepCount = activeTickets.filter((o) => o.status === 'PREPARING').length;
    return {
      ACTIVE: activeTickets.length,
      NEW: newCount,
      PREPARING: prepCount,
      READY: readyTickets.length,
    };
  }, [activeTickets, readyTickets]);

  const displayedTickets = useMemo(() => {
    if (laneFilter === 'ACTIVE') return activeTickets;
    if (laneFilter === 'READY') return readyTickets;
    return activeTickets.filter((o) => o.status === laneFilter);
  }, [activeTickets, readyTickets, laneFilter]);

  const avgWaitMinutes = useMemo(() => {
    if (activeTickets.length === 0) return 0;
    const totalMin = activeTickets.reduce(
      (sum, o) => sum + Math.max(0, (Date.now() - new Date(o.createdAt).getTime()) / 60000),
      0
    );
    return Math.round(totalMin / activeTickets.length);
  }, [activeTickets]);

  return (
    <DashboardShell>
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <UtensilsCrossed className="w-6 h-6 text-amber-400" />
            Kitchen Display System (KDS)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Comfortable live prep board with automatic wait-time urgency & instant waiter pickup alerts
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            Avg Wait: <span className="text-white font-extrabold">{avgWaitMinutes}m</span>
          </div>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-amber-400' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Lane Filter Pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { key: 'ACTIVE', label: `All Active (${counts.ACTIVE})`, icon: UtensilsCrossed },
          { key: 'NEW', label: `New Queue (${counts.NEW})`, icon: Clock },
          { key: 'PREPARING', label: `Preparing (${counts.PREPARING})`, icon: Flame },
          { key: 'READY', label: `Ready for Pickup (${counts.READY})`, icon: CheckCircle2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = laneFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setLaneFilter(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                isActive
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-glow-amber'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-xs">Loading incoming kitchen tickets...</div>
      ) : displayedTickets.length === 0 ? (
        <div className="glass-panel rounded-2xl p-16 text-center border border-slate-800">
          <UtensilsCrossed className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-200">
            {laneFilter === 'READY' ? 'No Plated Orders Awaiting Pickup' : 'All Kitchen Tickets Plated!'}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            New orders from table QR menus or waiter POS appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedTickets.map((order) => (
            <KdsTicketCard
              key={order._id}
              order={order}
              onUpdateStatus={(orderId, status) => updateStatusMutation.mutate({ orderId, status })}
            />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
