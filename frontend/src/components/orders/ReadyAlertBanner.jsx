import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useAlertStore } from '../../store/useAlertStore.js';

export function ReadyAlertBanner({ onMarkServed }) {
  const { readyAlerts, dismissAlert } = useAlertStore();

  if (readyAlerts.length === 0) return null;

  return (
    <div className="mb-6 space-y-2">
      {readyAlerts.map((alert) => (
        <div
          key={alert.id}
          className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-500/40 shadow-glow-emerald flex items-center justify-between animate-in slide-in-from-top-3 duration-200"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-bold animate-bounce">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-emerald-400">
                  ORDER READY FOR TABLE {alert.tableNumber}
                </span>
                <span className="text-[10px] text-slate-400">Just Now</span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {alert.items?.map((i) => `${i.quantity}x ${i.name}`).join(', ') || 'Ready for pickup'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onMarkServed && (
              <button
                onClick={() => {
                  onMarkServed(alert.id);
                  dismissAlert(alert.id);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-glow-emerald"
              >
                <CheckCheck className="w-4 h-4" />
                Mark Served
              </button>
            )}
            <button
              onClick={() => dismissAlert(alert.id)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
