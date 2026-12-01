import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BellRing, Plus, Coffee, Sparkles } from 'lucide-react';
import { tablesApi } from '../api/staff.api.js';
import { ordersApi } from '../api/orders.api.js';
import { menuApi } from '../api/menu.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { ReadyAlertBanner } from '../components/orders/ReadyAlertBanner.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function WaiterWorkspacePage() {
  const queryClient = useQueryClient();
  const [selectedTable, setSelectedTable] = useState(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [orderNotes, setOrderNotes] = useState('');

  const { data: tables = [], refetch: refetchTables } = useQuery({
    queryKey: ['tables'],
    queryFn: tablesApi.getTables,
    refetchInterval: 5000,
  });

  const { data: menuItems = [] } = useQuery({
    queryKey: ['menu'],
    queryFn: () => menuApi.getMenu(true),
  });

  const markServedMutation = useMutation({
    mutationFn: (orderId) => ordersApi.updateStatus(orderId, 'SERVED'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      toast.success('Order marked as served to table');
    },
  });

  const createWaiterOrderMutation = useMutation({
    mutationFn: (payload) => ordersApi.submitWaiterOrder(payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      setIsOrderModalOpen(false);
      setCartItems([]);
      setOrderNotes('');
      toast.success(`Order placed for ${order.tableNumber}`);
    },
    onError: (err) => {
      toast.error('Order failed', { description: err.response?.data?.message });
    },
  });

  const addItemToPOS = (item) => {
    const existing = cartItems.find((i) => i.menuItemId === item._id);
    if (existing) {
      setCartItems(cartItems.map((i) => (i.menuItemId === item._id ? { ...i, quantity: i.quantity + 1 } : i)));
    } else {
      setCartItems([...cartItems, { menuItemId: item._id, name: item.name, price: item.price, quantity: 1 }]);
    }
  };

  const handleCreateOrder = () => {
    if (!selectedTable || cartItems.length === 0) return;
    createWaiterOrderMutation.mutate({
      tableNumber: selectedTable.tableNumber,
      items: cartItems,
      notes: orderNotes,
    });
  };

  return (
    <DashboardShell>
      {/* Ready to Serve Real-Time Banner */}
      <ReadyAlertBanner onMarkServed={(orderId) => markServedMutation.mutate(orderId)} />

      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BellRing className="w-6 h-6 text-amber-400" />
            Waiter POS & Table Service
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Tap a table to take manual orders or review active dining status
          </p>
        </div>
      </div>

      {/* 12-Table Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
        {tables.map((table) => {
          const isOccupied = table.status === 'OCCUPIED';
          const isBilling = table.status === 'BILLING';

          return (
            <button
              key={table._id}
              onClick={() => {
                setSelectedTable(table);
                setIsOrderModalOpen(true);
              }}
              className={`p-4 rounded-2xl glass-panel text-left border transition-all ${
                isOccupied
                  ? 'border-amber-500/40 bg-amber-500/5'
                  : isBilling
                  ? 'border-rose-500/40 bg-rose-500/5'
                  : 'border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-lg font-black text-white">{table.tableNumber}</span>
                <Badge
                  variant={isOccupied ? 'amber' : isBilling ? 'rose' : 'emerald'}
                  size="xs"
                >
                  {table.status}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-400">Seats {table.capacity}</p>
              <div className="mt-3 text-[10px] font-bold text-amber-400 flex items-center gap-1">
                <Plus className="w-3 h-3" /> Take Order
              </div>
            </button>
          );
        })}
      </div>

      {/* Waiter Manual POS Modal */}
      <Modal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        title={`Take POS Order for ${selectedTable?.tableNumber}`}
        maxWidth="max-w-2xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            <h4 className="text-xs font-bold text-slate-400 uppercase">Quick Menu Selector</h4>
            {menuItems.map((item) => (
              <button
                key={item._id}
                onClick={() => addItemToPOS(item)}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-left transition-all"
              >
                <span className="text-xs font-semibold text-slate-200 truncate">{item.name}</span>
                <span className="text-xs font-extrabold text-amber-400">${item.price.toFixed(2)}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col justify-between border-l border-slate-800 pl-4">
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Order Items</h4>
              {cartItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No items added yet</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {cartItems.map((c, idx) => (
                    <div key={idx} className="flex justify-between text-xs text-slate-300">
                      <span>{c.quantity}x {c.name}</span>
                      <span className="font-bold text-amber-400">${(c.price * c.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 mt-4 space-y-3">
              <input
                type="text"
                placeholder="Kitchen notes..."
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
              />
              <Button
                onClick={handleCreateOrder}
                loading={createWaiterOrderMutation.isPending}
                disabled={cartItems.length === 0}
                className="w-full font-bold py-2.5"
              >
                Send to Kitchen
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </DashboardShell>
  );
}
