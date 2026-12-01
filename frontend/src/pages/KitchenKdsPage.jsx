import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { UtensilsCrossed, RefreshCw } from 'lucide-react';
import { ordersApi } from '../api/orders.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { KdsTicketCard } from '../components/orders/KdsTicketCard.jsx';

export function KitchenKdsPage() {
  const queryClient = useQueryClient();

  const { data: tickets = [], isLoading, refetch } = useQuery({
    queryKey: ['kdsTickets'],
    queryFn: ordersApi.getKdsOrders,
    refetchInterval: 5000,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ orderId, status }) => ordersApi.updateStatus(orderId, status),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['kdsTickets'] });
      toast.success(`Order marked as ${vars.status}`);
    },
  });

  const handleUpdate = (orderId, status) => {
    updateStatusMutation.mutate({ orderId, status });
  };

  return (
    <DashboardShell>
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <UtensilsCrossed className="w-6 h-6 text-amber-400" />
            Kitchen Display System (KDS)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time ticket orders with elapsed preparation timers
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
            Active Tickets: <span className="text-amber-400 font-bold">{tickets.length}</span>
          </span>
          <button
            onClick={() => refetch()}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500">Loading incoming kitchen tickets...</div>
      ) : tickets.length === 0 ? (
        <div className="glass-panel rounded-2xl p-16 text-center border border-slate-800">
          <UtensilsCrossed className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-300">All Kitchen Tickets Plated!</h3>
          <p className="text-xs text-slate-500 mt-1">
            New orders from table QR codes or waiters will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tickets.map((order) => (
            <KdsTicketCard
              key={order._id}
              order={order}
              onUpdateStatus={handleUpdate}
            />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
