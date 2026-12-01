import React from 'react';
import { X, Plus, Minus, Send, Sparkles } from 'lucide-react';
import { useCartStore } from '../../store/useCartStore.js';
import { Button } from '../ui/Button.jsx';

export function QrCartDrawer({ isOpen, onClose, onSubmitOrder, isSubmitting }) {
  const { items, updateQuantity, updateItemNotes, notes, setNotes, getTotalAmount } = useCartStore();
  const total = getTotalAmount();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md mx-auto glass-panel rounded-t-3xl border-t border-slate-700 p-5 max-h-[85vh] flex flex-col animate-in slide-in-from-bottom duration-300">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-extrabold text-white">Your Order Basket</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-3 space-y-3">
          {items.map((item) => (
            <div key={item.menuItemId} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-100">{item.name}</h4>
                  <span className="text-xs font-semibold text-amber-400">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-slate-800 rounded-lg p-1">
                  <button
                    onClick={() => updateQuantity(item.menuItemId, -1)}
                    className="p-1 text-slate-300 hover:text-white"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-bold text-white px-1.5">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.menuItemId, 1)}
                    className="p-1 text-slate-300 hover:text-white"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                placeholder="Kitchen notes (e.g., less ice, extra shot)..."
                value={item.notes || ''}
                onChange={(e) => updateItemNotes(item.menuItemId, e.target.value)}
                className="w-full mt-2 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
              />
            </div>
          ))}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              General Table Instruction:
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Allergies or delivery notes..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Grand Total:</span>
            <span className="text-xl font-extrabold text-amber-400">${total.toFixed(2)}</span>
          </div>
          <Button
            onClick={onSubmitOrder}
            loading={isSubmitting}
            className="w-full py-3.5 text-sm font-bold shadow-glow-amber"
          >
            <Send className="w-4 h-4 mr-2" />
            Send Order to Kitchen
          </Button>
        </div>
      </div>
    </div>
  );
}
