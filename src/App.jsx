import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppContext } from './context/AppContext';
import LoginPage from './pages/LoginPage';
import WorkerPortal from './pages/WorkerPortal';
import HRAdminSuite from './pages/HRAdminSuite';
import IvrCallBridge from './pages/ivr/IvrCallBridge';

/* ── Route guard component ── */
function ProtectedRoute({ allowedRole, children }) {
  const { state } = useAppContext();
  if (!state.currentUser) return <Navigate to="/" replace />;
  if (state.currentUser.role !== allowedRole) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LoginPage />} />

      {/* Toll-Free IVR Call Bridge (Dual Mobile/Laptop Mode) */}
      <Route path="/ivr" element={<IvrCallBridge />} />
      <Route path="/call-bridge" element={<IvrCallBridge />} />

      {/* Worker Portal – role-gated */}
      <Route
        path="/worker/*"
        element={
          <ProtectedRoute allowedRole="worker">
            <WorkerPortal />
          </ProtectedRoute>
        }
      />

      {/* HR Admin Suite – role-gated */}
      <Route
        path="/hr/*"
        element={
          <ProtectedRoute allowedRole="hr">
            <HRAdminSuite />
          </ProtectedRoute>
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
