import React from 'react';

export function Card({ children, className = '', glow = false }) {
  return (
    <div
      className={`glass-panel rounded-2xl p-6 relative overflow-hidden transition-all duration-200 ${
        glow ? 'border-amber-500/30 shadow-glow-amber' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between pb-4 border-b border-slate-800/80 mb-5 ${className}`}>
      <div>
        <h3 className="text-lg font-bold text-slate-100 tracking-tight">{title}</h3>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
