import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes.jsx';
import { useSocketSync } from './hooks/useSocketSync.js';

export default function App() {
  // Global Realtime Socket Listener
  useSocketSync();

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
