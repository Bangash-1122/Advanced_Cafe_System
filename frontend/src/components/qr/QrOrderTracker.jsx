import React from 'react';
import { Clock, ChefHat, CheckCircle2, Sparkles } from 'lucide-react';
import { Badge } from '../ui/Badge.jsx';

export function QrOrderTracker({ order }) {
  if (!order) return null;

  const steps = [
    { key: 'NEW', label: 'Ticket Received', icon: Clock },
    { key: 'PREPARING', label: 'Chef Preparing', icon: ChefHat },
    { key: 'READY', label: 'Order Ready', icon: Sparkles },
    { key: 'SERVED', label: 'Served to Table', icon: CheckCircle2 },
  ];

  const currentIdx = steps.findIndex((s) => s.key === order.status);

  return (
    <div className="glass-panel rounded-2xl p-5 border border-amber-500/30 shadow-glow-amber mb-6 animate-in fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
            Live Ticket Tracker
          </span>
          <h3 className="text-sm font-extrabold text-white">#{order.orderNumber}</h3>
        </div>
        <Badge
          variant={
            order.status === 'READY'
              ? 'emerald'
              : order.status === 'PREPARING'
              ? 'amber'
              : 'cyan'
          }
        >
          {order.status}
        </Badge>
      </div>

      <div className="flex items-center justify-between relative my-4">
        <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-slate-800 -translate-y-1/2 -z-0"></div>
        {steps.map((st, idx) => {
          const Icon = st.icon;
          const isDone = idx <= currentIdx;
          const isCurrent = idx === currentIdx;

          return (
            <div key={st.key} className="flex flex-col items-center relative z-10">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  isCurrent
                    ? 'bg-amber-500 text-slate-950 font-bold ring-4 ring-amber-500/20 shadow-glow-amber'
                    : isDone
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-semibold text-slate-300 mt-1.5 text-center max-w-[60px]">
                {st.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
