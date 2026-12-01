import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  BellRing,
  Plus,
  Minus,
  Volume2,
  VolumeX,
  CheckCheck,
  ArrowRight,
  Search,
  Utensils,
  Receipt,
  Clock,
  Users,
} from 'lucide-react';
import { tablesApi } from '../api/staff.api.js';
import { ordersApi } from '../api/orders.api.js';
import { menuApi } from '../api/menu.api.js';
import { useAlertStore } from '../store/useAlertStore.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';

function formatMinutesAgo(dateStr) {
  if (!dateStr) return 'Just now';
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000));
  if (diffMin === 0) return 'Ready just now';
  return `Ready ${diffMin} min ago`;
}

export function WaiterWorkspacePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { soundEnabled, toggleSound, dismissAlert } = useAlertStore();

  const [selectedTable, setSelectedTable] = useState(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [pickupOrderModal, setPickupOrderModal] = useState(null);
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'READY' | 'OCCUPIED' | 'FREE' | 'BILLING'
  const [menuCategory, setMenuCategory] = useState('ALL');
  const [menuSearch, setMenuSearch] = useState('');
  const [cartItems, setCartItems] = useState([]);
  const [orderNotes, setOrderNotes] = useState('');

  const { data: tables = [] } = useQuery({
    queryKey: ['tables'],
    queryFn: tablesApi.getTables,
    refetchInterval: 5000,
  });

  const { data: readyOrders = [] } = useQuery({
    queryKey: ['readyOrders'],
    queryFn: () => ordersApi.getAllOrders({ status: 'READY' }),
    refetchInterval: 5000,
  });

  const { data: menuItems = [] } = useQuery({
    queryKey: ['menu'],
    queryFn: () => menuApi.getMenu(true),
  });

  const markServedMutation = useMutation({
    mutationFn: (orderId) => ordersApi.updateStatus(orderId, 'SERVED'),
    onSuccess: (_, orderId) => {
      dismissAlert(orderId);
      setPickupOrderModal(null);
      queryClient.invalidateQueries({ queryKey: ['readyOrders'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      toast.success('Order marked as served to table');
    },
  });

  const createWaiterOrderMutation = useMutation({
    mutationFn: (payload) => ordersApi.submitWaiterOrder(payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['kdsTickets'] });
      setIsOrderModalOpen(false);
      setCartItems([]);
      setOrderNotes('');
      toast.success(`Order #${order.orderNumber} sent to kitchen for ${order.tableNumber}`);
    },
    onError: (err) => {
      toast.error('Order failed', { description: err.response?.data?.message });
    },
  });

  // Map tableNumber -> list of READY orders
  const readyByTable = useMemo(() => {
    const map = new Map();
    for (const ord of readyOrders) {
      const list = map.get(ord.tableNumber) || [];
      list.push(ord);
      map.set(ord.tableNumber, list);
    }
    return map;
  }, [readyOrders]);

  const counts = useMemo(() => {
    let readyTables = 0;
    let occupied = 0;
    let free = 0;
    let billing = 0;
    for (const t of tables) {
      if (readyByTable.has(t.tableNumber)) readyTables += 1;
      if (t.status === 'OCCUPIED') occupied += 1;
      else if (t.status === 'BILLING') billing += 1;
      else free += 1;
    }
    return {
      ALL: tables.length,
      READY: readyTables,
      OCCUPIED: occupied,
      FREE: free,
      BILLING: billing,
    };
  }, [tables, readyByTable]);

  const filteredTables = useMemo(() => {
    if (filterMode === 'ALL') return tables;
    if (filterMode === 'READY') return tables.filter((t) => readyByTable.has(t.tableNumber));
    return tables.filter((t) => t.status === filterMode);
  }, [tables, filterMode, readyByTable]);

  const categories = useMemo(() => {
    const set = new Set(menuItems.map((m) => m.category));
    return ['ALL', ...Array.from(set)];
  }, [menuItems]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      const catMatch = menuCategory === 'ALL' || item.category === menuCategory;
      const searchMatch = item.name.toLowerCase().includes(menuSearch.trim().toLowerCase());
      return catMatch && searchMatch;
    });
  }, [menuItems, menuCategory, menuSearch]);

  const addItemToPOS = (item) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.menuItemId === item._id);
      if (existing) {
        return prev.map((i) => (i.menuItemId === item._id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { menuItemId: item._id, name: item.name, price: item.price, quantity: 1 }];
    });
  };

  const decrementItemFromPOS = (menuItemId) => {
    setCartItems((prev) =>
      prev
        .map((i) => (i.menuItemId === menuItemId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const cartTotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const openOrderModalForTable = (table) => {
    setSelectedTable(table);
    setCartItems([]);
    setOrderNotes('');
    setIsOrderModalOpen(true);
  };

  const handleCreateOrder = () => {
    if (!selectedTable || cartItems.length === 0) return;
    createWaiterOrderMutation.mutate({
      tableNumber: selectedTable.tableNumber,
      items: cartItems,
      notes: orderNotes,
    });
  };

  const featuredReadyOrder = readyOrders[0] || null;

  return (
    <DashboardShell>
      {/* Top Header with Sound Alerts Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BellRing className="w-6 h-6 text-amber-400" />
            Waiter POS & Table Service
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Take manual table orders, add items to active tables, and serve ready kitchen pickups
          </p>
        </div>

        <button
          type="button"
          onClick={toggleSound}
          className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
            soundEnabled
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
          <span>Sound alerts</span>
          <span
            className={`w-8 h-4 rounded-full p-0.5 transition-colors flex items-center ${
              soundEnabled ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
            }`}
          >
            <span className="w-3 h-3 rounded-full bg-white shadow" />
          </span>
        </button>
      </div>

      {/* Prominent Ready for Pickup Banner (from live DB READY orders) */}
      {featuredReadyOrder && (
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-slate-900 to-slate-900 border border-emerald-500/40 shadow-glow-emerald flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shadow-glow-emerald animate-pulse">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-extrabold text-white">
                  Table {featuredReadyOrder.tableNumber} &bull; #{featuredReadyOrder.orderNumber} ready
                </span>
                <Badge variant="emerald" size="xs">
                  {readyOrders.length} Ready
                </Badge>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {featuredReadyOrder.items.map((i) => `${i.quantity}x ${i.name}`).join(' • ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatMinutesAgo(featuredReadyOrder.readyAt || featuredReadyOrder.updatedAt)}
            </span>
            <Button
              variant="emerald"
              size="sm"
              loading={markServedMutation.isPending}
              onClick={() => markServedMutation.mutate(featuredReadyOrder._id)}
              className="font-bold"
            >
              <CheckCheck className="w-4 h-4 mr-1" />
              Mark served
            </Button>
          </div>
        </div>
      )}

      {/* Dining Room Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h3 className="text-sm font-extrabold text-slate-200 uppercase tracking-wider">Dining Room</h3>
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'ALL', label: `All tables (${counts.ALL})` },
            { key: 'READY', label: `Ready for pickup (${counts.READY})` },
            { key: 'OCCUPIED', label: `Occupied (${counts.OCCUPIED})` },
            { key: 'FREE', label: `Free (${counts.FREE})` },
            { key: 'BILLING', label: `Billing (${counts.BILLING})` },
          ].map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setFilterMode(pill.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                filterMode === pill.key
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-glow-amber'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* 12-Table Comfortable Service Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredTables.map((table) => {
          const tableReadyOrders = readyByTable.get(table.tableNumber) || [];
          const hasReady = tableReadyOrders.length > 0;
          const isOccupied = table.status === 'OCCUPIED';
          const isBilling = table.status === 'BILLING';

          return (
            <div
              key={table._id}
              className={`p-4 rounded-2xl glass-panel border flex flex-col justify-between transition-all glass-card-hover ${
                hasReady
                  ? 'border-emerald-500/60 bg-emerald-500/5 shadow-glow-emerald'
                  : isBilling
                  ? 'border-rose-500/40 bg-rose-500/5'
                  : isOccupied
                  ? 'border-amber-500/40 bg-amber-500/5'
                  : 'border-slate-800/80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xl font-black text-white">{table.tableNumber}</span>
                  <Badge
                    variant={hasReady ? 'emerald' : isBilling ? 'rose' : isOccupied ? 'amber' : 'emerald'}
                    size="xs"
                  >
                    {table.status}
                  </Badge>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> Seats {table.capacity}
                  </span>
                  {hasReady && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                      {tableReadyOrders.length} ready ticket{tableReadyOrders.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>

              {/* Context-aware Action Button */}
              <div className="pt-2 border-t border-slate-800/60 flex gap-2">
                {hasReady ? (
                  <>
                    <Button
                      variant="emerald"
                      size="sm"
                      onClick={() => setPickupOrderModal(tableReadyOrders[0])}
                      className="flex-1 font-bold"
                    >
                      View pickup <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                    <button
                      type="button"
                      onClick={() => openOrderModalForTable(table)}
                      title="Add more items"
                      className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </>
                ) : isBilling ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => navigate('/billing')}
                    className="w-full font-bold"
                  >
                    <Receipt className="w-3.5 h-3.5 mr-1.5" />
                    View bill <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                ) : isOccupied ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => openOrderModalForTable(table)}
                    className="w-full font-bold"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Add items
                  </Button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openOrderModalForTable(table)}
                    className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-200 hover:text-amber-400 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Take order
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pickup Details Modal */}
      <Modal
        isOpen={!!pickupOrderModal}
        onClose={() => setPickupOrderModal(null)}
        title={`Kitchen Pickup: Table ${pickupOrderModal?.tableNumber}`}
      >
        {pickupOrderModal && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="font-bold text-slate-300">Order #{pickupOrderModal.orderNumber}</span>
              <Badge variant="emerald">READY TO SERVE</Badge>
            </div>
            <div className="space-y-2">
              {pickupOrderModal.items.map((it, idx) => (
                <div key={idx} className="flex justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="font-bold text-white">
                    {it.quantity}x {it.name}
                  </span>
                  <span className="text-amber-400 font-bold">
                    ${(it.price * it.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            {pickupOrderModal.notes && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300">
                Note: {pickupOrderModal.notes}
              </div>
            )}
            <Button
              variant="emerald"
              loading={markServedMutation.isPending}
              onClick={() => markServedMutation.mutate(pickupOrderModal._id)}
              className="w-full py-2.5 font-bold"
            >
              <CheckCheck className="w-4 h-4 mr-1.5" />
              Confirm Served to Table
            </Button>
          </div>
        )}
      </Modal>

      {/* Comfortable Waiter Manual POS Modal */}
      <Modal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        title={`POS Order — Table ${selectedTable?.tableNumber}`}
        maxWidth="max-w-3xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
          {/* Menu Catalog (3 cols) */}
          <div className="md:col-span-3 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search espresso, pastries, breakfast..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMenuCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all ${
                    menuCategory === cat
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {filteredMenu.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => addItemToPOS(item)}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 text-left transition-all"
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-xs font-bold text-slate-100 truncate">{item.name}</div>
                    <div className="text-[10px] text-slate-500">{item.category}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-extrabold text-amber-400">
                      ${item.price.toFixed(2)}
                    </span>
                    <span className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Current Order Ticket (2 cols) */}
          <div className="md:col-span-2 flex flex-col justify-between border-t md:border-t-0 md:border-l border-slate-800 pt-4 md:pt-0 md:pl-4">
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-amber-400" />
                Order Ticket ({cartItems.reduce((s, c) => s + c.quantity, 0)} items)
              </h4>

              {cartItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-10 text-center bg-slate-900/40 rounded-xl border border-dashed border-slate-800">
                  Tap items on the left to build order
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {cartItems.map((c) => (
                    <div
                      key={c.menuItemId}
                      className="flex items-center justify-between p-2 rounded-xl bg-slate-900 border border-slate-800 text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-semibold text-white truncate">{c.name}</div>
                        <div className="text-[10px] text-amber-400 font-bold">
                          ${(c.price * c.quantity).toFixed(2)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => decrementItemFromPOS(c.menuItemId)}
                          className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-bold text-white">{c.quantity}</span>
                        <button
                          type="button"
                          onClick={() => addItemToPOS({ _id: c.menuItemId, name: c.name, price: c.price })}
                          className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 mt-4 space-y-3">
              <input
                type="text"
                placeholder="Kitchen notes (e.g. oat milk, extra hot)..."
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
              />
              <div className="flex justify-between items-center text-xs px-1">
                <span className="text-slate-400 font-semibold">Subtotal</span>
                <span className="text-base font-black text-amber-400">${cartTotal.toFixed(2)}</span>
              </div>
              <Button
                onClick={handleCreateOrder}
                loading={createWaiterOrderMutation.isPending}
                disabled={cartItems.length === 0}
                className="w-full font-bold py-2.5"
              >
                Send KOT to Kitchen
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </DashboardShell>
  );
}
