import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LoadingState } from "./components/AsyncState";
import { useAuth } from "./context/AuthContext";
import { getRoleDashboardPath } from "./utils/roleRoutes";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import OAuthCallbackPage from "./pages/OAuthCallbackPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import RoleSelectPage from "./pages/RoleSelectPage";
import SupplierDashboard from "./pages/SupplierDashboard";
import CollectorDashboard from "./pages/CollectorDashboard";
import RecyclerDashboard from "./pages/RecyclerDashboard";
import AdminDashboard from "./pages/AdminDashboard";

/**
 * Waits for the session, sends signed-out users to login, and sends users
 * on another role's workspace to their own.
 */
const RoleRoute = ({ role, children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingState label="Loading your workspace…" />;
  }
  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }
  if (user.role !== role) {
    return <Navigate to={getRoleDashboardPath(user.role)} replace />;
  }
  return children;
};

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        {/* Targets of backend redirects: Google OAuth and the password reset email */}
        <Route path="/auth/callback" element={<OAuthCallbackPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/select-role" element={<RoleSelectPage />} />

        {/* Role Dashboards */}
        <Route
          path="/supplier/dashboard"
          element={
            <RoleRoute role="supplier">
              <SupplierDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/collector/dashboard"
          element={
            <RoleRoute role="collector">
              <CollectorDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/recycler/dashboard"
          element={
            <RoleRoute role="recycler">
              <RecyclerDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <RoleRoute role="admin">
              <AdminDashboard />
            </RoleRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
