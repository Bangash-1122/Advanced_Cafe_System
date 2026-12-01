import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, ChefHat, Flame, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { Badge } from '../ui/Badge.jsx';

export function KdsTicketCard({ order, onUpdateStatus }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const start = new Date(order.createdAt).getTime();
    const update = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [order.createdAt]);

  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const isUrgent = minutes >= 12 && order.status !== 'READY';
  const isAttention = minutes >= 6 && minutes < 12 && order.status !== 'READY';
  const isPreparing = order.status === 'PREPARING';
  const isReady = order.status === 'READY';

  return (
    <div
      className={`glass-panel rounded-2xl p-5 border flex flex-col justify-between transition-all ${
        isReady
          ? 'border-emerald-500/45 bg-emerald-500/5'
          : isUrgent
          ? 'border-rose-500/60 shadow-[0_0_24px_-4px_rgba(244,63,94,0.35)]'
          : isPreparing
          ? 'border-amber-500/45 bg-amber-500/5'
          : 'border-slate-800/80'
      }`}
    >
      <div>
        {/* Ticket Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-800/80 mb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black text-white">{order.tableNumber}</span>
              <Badge variant={order.source === 'QR' ? 'cyan' : 'amber'} size="xs">
                {order.source}
              </Badge>
              <Badge
                variant={isReady ? 'emerald' : isPreparing ? 'amber' : 'slate'}
                size="xs"
              >
                {order.status}
              </Badge>
            </div>
            <span className="text-[11px] font-mono text-slate-400 mt-0.5 block">
              #{order.orderNumber}
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1.5 rounded-xl border ${
              isReady
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                : isUrgent
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 animate-pulse'
                : isAttention
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>
              {minutes}:{seconds < 10 ? `0${seconds}` : seconds}
            </span>
          </div>
        </div>

        {/* Order Items */}
        <div className="space-y-2.5 mb-4">
          {order.items.map((it, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/70 text-xs"
            >
              <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 font-black text-xs shrink-0">
                {it.quantity}x
              </span>
              <div className="min-w-0">
                <span className="font-bold text-slate-100 block leading-snug">{it.name}</span>
                {it.notes && (
                  <p className="text-[11px] text-amber-300 italic mt-0.5">Note: {it.notes}</p>
                )}
              </div>
            </div>
          ))}

          {order.notes && (
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300 font-medium">
              Kitchen Note: {order.notes}
            </div>
          )}
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-slate-800/80">
        {order.status === 'NEW' && (
          <Button
            onClick={() => onUpdateStatus(order._id, 'PREPARING')}
            variant="primary"
            size="sm"
            className="w-full py-2.5 font-bold"
          >
            <Flame className="w-4 h-4 mr-1.5" />
            Start Preparing
          </Button>
        )}

        {order.status === 'PREPARING' && (
          <Button
            onClick={() => onUpdateStatus(order._id, 'READY')}
            variant="emerald"
            size="sm"
            className="w-full py-2.5 font-bold shadow-glow-emerald"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            Mark Ready (Alert Waiter)
          </Button>
        )}

        {order.status === 'READY' && (
          <div className="w-full py-2 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Plated & Waiting for Waiter Pickup
          </div>
        )}
      </div>
    </div>
  );
}
