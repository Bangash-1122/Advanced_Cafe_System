import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore.js';

export function ProtectedRoute({ allowedRoles = [] }) {
  const { user, token } = useAuthStore();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && user.role !== 'OWNER' && !allowedRoles.includes(user.role)) {
    // Redirect staff to their default operational workspace
    if (user.role === 'KITCHEN') return <Navigate to="/kitchen" replace />;
    if (user.role === 'WAITER') return <Navigate to="/waiter" replace />;
    if (user.role === 'CASHIER') return <Navigate to="/billing" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
