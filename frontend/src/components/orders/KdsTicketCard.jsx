import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, ChefHat } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { Badge } from '../ui/Badge.jsx';

export function KdsTicketCard({ order, onUpdateStatus }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const start = new Date(order.createdAt).getTime();
    const update = () => {
      setElapsedSeconds(Math.floor((Date.now() - start) / 1000));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [order.createdAt]);

  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const isUrgent = minutes >= 10;

  return (
    <div
      className={`glass-panel rounded-2xl p-5 border flex flex-col justify-between transition-all ${
        isUrgent
          ? 'border-rose-500/50 shadow-[0_0_20px_-2px_rgba(244,63,94,0.3)]'
          : 'border-slate-800/80'
      }`}
    >
      <div>
        {/* Ticket Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold text-amber-400">
              {order.tableNumber}
            </span>
            <Badge variant="cyan" size="xs">
              {order.source}
            </Badge>
          </div>
          <div
            className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg ${
              isUrgent ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>
              {minutes}:{seconds < 10 ? `0${seconds}` : seconds}
            </span>
          </div>
        </div>

        {/* Order Items */}
        <div className="space-y-2 mb-4">
          {order.items.map((it, idx) => (
            <div key={idx} className="flex items-start justify-between text-xs">
              <div>
                <span className="font-extrabold text-slate-100 mr-2 text-sm">
                  {it.quantity}x
                </span>
                <span className="font-semibold text-slate-200">{it.name}</span>
                {it.notes && (
                  <p className="text-[11px] text-amber-400 italic mt-0.5">Note: {it.notes}</p>
                )}
              </div>
            </div>
          ))}
          {order.notes && (
            <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300">
              Table Note: {order.notes}
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-3 border-t border-slate-800/80 flex gap-2">
        {order.status === 'NEW' ? (
          <Button
            onClick={() => onUpdateStatus(order._id, 'PREPARING')}
            variant="primary"
            size="sm"
            className="w-full font-bold"
          >
            <ChefHat className="w-3.5 h-3.5 mr-1.5" />
            Start Preparing
          </Button>
        ) : (
          <Button
            onClick={() => onUpdateStatus(order._id, 'READY')}
            variant="emerald"
            size="sm"
            className="w-full font-bold shadow-glow-emerald"
          >
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
            Mark Ready (Alert Waiter)
          </Button>
        )}
      </div>
    </div>
  );
}
