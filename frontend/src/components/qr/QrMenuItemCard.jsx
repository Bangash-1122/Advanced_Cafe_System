import React from 'react';
import { Plus, Clock } from 'lucide-react';

export function QrMenuItemCard({ item, onAdd }) {
  return (
    <div className="glass-panel rounded-2xl p-3.5 border border-slate-800/80 flex gap-3.5 glass-card-hover relative">
      <img
        src={item.imageUrl || 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=300&q=80'}
        alt={item.name}
        className="w-24 h-24 rounded-xl object-cover flex-shrink-0 bg-slate-900"
      />
      <div className="flex-1 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex items-start justify-between gap-1">
            <h4 className="text-sm font-bold text-slate-100 truncate">{item.name}</h4>
            <span className="text-sm font-extrabold text-amber-400 flex-shrink-0">
              ${item.price.toFixed(2)}
            </span>
          </div>
          <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-400" />
            {item.prepTimeMinutes || 5} mins
          </span>
          <button
            onClick={() => onAdd(item)}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-glow-amber active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
