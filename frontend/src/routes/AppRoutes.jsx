import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute.jsx';

// 12 SRS Application Pages + Role Permissions Center
import { QrMenuPage } from '../pages/QrMenuPage.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { KitchenKdsPage } from '../pages/KitchenKdsPage.jsx';
import { WaiterWorkspacePage } from '../pages/WaiterWorkspacePage.jsx';
import { BillingClosingPage } from '../pages/BillingClosingPage.jsx';
import { OwnerDashboardPage } from '../pages/OwnerDashboardPage.jsx';
import { InventoryPage } from '../pages/InventoryPage.jsx';
import { MenuManagerPage } from '../pages/MenuManagerPage.jsx';
import { ExpensesPage } from '../pages/ExpensesPage.jsx';
import { VendorsPage } from '../pages/VendorsPage.jsx';
import { StaffManagementPage } from '../pages/StaffManagementPage.jsx';
import { MonthlyReportsPage } from '../pages/MonthlyReportsPage.jsx';
import { RolePermissionsPage } from '../pages/RolePermissionsPage.jsx';

export function AppRoutes() {
  return (
    <Routes>
      {/* 1. Public Customer Table QR Menu */}
      <Route path="/qr/:tableCode" element={<QrMenuPage />} />

      {/* 2. Staff Authentication */}
      <Route path="/login" element={<LoginPage />} />

      {/* 3. Strict Owner-Only Governance & Reports */}
      <Route element={<ProtectedRoute allowedRoles={['OWNER']} />}>
        <Route path="/roles" element={<RolePermissionsPage />} />
        <Route path="/reports" element={<MonthlyReportsPage />} />
      </Route>

      {/* 4. Manager & Owner Operations */}
      <Route element={<ProtectedRoute allowedRoles={['OWNER', 'MANAGER']} />}>
        <Route path="/dashboard" element={<OwnerDashboardPage />} />
        <Route path="/menu-manage" element={<MenuManagerPage />} />
        <Route path="/vendors" element={<VendorsPage />} />
        <Route path="/staff" element={<StaffManagementPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
      </Route>

      {/* 5. Kitchen Display System */}
      <Route element={<ProtectedRoute allowedRoles={['KITCHEN', 'MANAGER', 'OWNER']} />}>
        <Route path="/kitchen" element={<KitchenKdsPage />} />
      </Route>

      {/* 6. Waiter POS & Ready Alert Chime */}
      <Route element={<ProtectedRoute allowedRoles={['WAITER', 'OWNER']} />}>
        <Route path="/waiter" element={<WaiterWorkspacePage />} />
      </Route>

      {/* 7. Cashier Billing & Day Closing */}
      <Route element={<ProtectedRoute allowedRoles={['CASHIER', 'OWNER']} />}>
        <Route path="/billing" element={<BillingClosingPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
      </Route>

      {/* Default fallback */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
