import React from 'react';
import { Coffee, ShoppingBag } from 'lucide-react';
import { useCartStore } from '../../store/useCartStore.js';

export function MobileQrShell({ tableCode, children, onOpenCart }) {
  const { getTotalCount, getTotalAmount } = useCartStore();
  const count = getTotalCount();
  const total = getTotalAmount();

  return (
    <div className="min-h-screen bg-surface-dark text-slate-100 flex flex-col max-w-md mx-auto shadow-2xl relative">
      {/* Top Mobile Bar */}
      <header className="sticky top-0 z-30 glass-panel border-b border-slate-800/80 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center shadow-glow-amber">
            <Coffee className="w-4 h-4 text-slate-950 font-bold" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-white">Café Luxe</h1>
            <p className="text-[10px] text-slate-400">Scan & Dine QR Menu</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400">
            Table {tableCode?.toUpperCase() || 'T1'}
          </span>
        </div>
      </header>

      {/* Page Content */}
      <main className="flex-1 p-4 pb-28">{children}</main>

      {/* Sticky Bottom Floating Cart Bar */}
      {count > 0 && (
        <div className="fixed bottom-4 left-0 right-0 max-w-md mx-auto px-4 z-40 animate-in slide-in-from-bottom duration-200">
          <button
            onClick={onOpenCart}
            className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3.5 px-5 rounded-2xl flex items-center justify-between shadow-glow-amber transition-all active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-full bg-slate-950 text-amber-400 text-xs flex items-center justify-center font-extrabold">
                {count}
              </span>
              <span className="text-sm font-bold">View Selected Cart</span>
            </div>
            <div className="flex items-center gap-1.5 text-base font-extrabold">
              <span>${total.toFixed(2)}</span>
              <ShoppingBag className="w-4 h-4 ml-1" />
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
