import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { menuApi } from '../api/menu.api.js';
import { ordersApi } from '../api/orders.api.js';
import { MobileQrShell } from '../components/layout/MobileQrShell.jsx';
import { QrMenuItemCard } from '../components/qr/QrMenuItemCard.jsx';
import { QrCartDrawer } from '../components/qr/QrCartDrawer.jsx';
import { QrOrderTracker } from '../components/qr/QrOrderTracker.jsx';
import { useCartStore } from '../store/useCartStore.js';
import { joinTableRoom } from '../sockets/socket.js';

export function QrMenuPage() {
  const { tableCode } = useParams();
  const normalizedTable = (tableCode || 'T1').toUpperCase();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { items, notes, addItem, clearCart, setTableNumber } = useCartStore();

  useEffect(() => {
    setTableNumber(normalizedTable);
    joinTableRoom(normalizedTable);
  }, [normalizedTable, setTableNumber]);

  // Fetch live public menu
  const { data: menuItems = [], isLoading } = useQuery({
    queryKey: ['publicMenu'],
    queryFn: () => menuApi.getMenu(true),
  });

  const categories = ['All', 'Coffee', 'Tea', 'Artisan Bakery', 'Desserts', 'Breakfast'];

  const filteredItems = menuItems.filter((item) =>
    selectedCategory === 'All' ? true : item.category === selectedCategory
  );

  const handleSubmitOrder = async () => {
    if (items.length === 0) return;
    setIsSubmitting(true);
    try {
      const orderPayload = {
        tableNumber: normalizedTable,
        items: items.map((i) => ({
          menuItemId: i.menuItemId,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          notes: i.notes || '',
        })),
        notes,
      };

      const placedOrder = await ordersApi.submitQrOrder(orderPayload);
      setActiveOrder(placedOrder);
      clearCart();
      setIsCartOpen(false);

      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#F59E0B', '#10B981', '#FFFFFF'],
      });

      toast.success('Order placed!', {
        description: `Ticket #${placedOrder.orderNumber} sent directly to the kitchen.`,
      });
    } catch (err) {
      toast.error('Failed to submit order', { description: err.response?.data?.message || err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MobileQrShell tableCode={normalizedTable} onOpenCart={() => setIsCartOpen(true)}>
      {/* Live Order Tracker */}
      {activeOrder && <QrOrderTracker order={activeOrder} />}

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Menu Cards */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-500 text-xs">Loading fresh menu...</div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <QrMenuItemCard key={item._id} item={item} onAdd={addItem} />
          ))}
        </div>
      )}

      {/* Cart Drawer */}
      <QrCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onSubmitOrder={handleSubmitOrder}
        isSubmitting={isSubmitting}
      />
    </MobileQrShell>
  );
}
