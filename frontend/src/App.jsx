import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import RoleSelectPage from "./pages/RoleSelectPage";
import SupplierDashboard from "./pages/SupplierDashboard";
import CollectorDashboard from "./pages/CollectorDashboard";

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/select-role" element={<RoleSelectPage />} />

        {/* Phase 2 Dashboard Placeholders */}
        <Route path="/supplier/dashboard" element={<SupplierDashboard />} />
        <Route path="/collector/dashboard" element={<CollectorDashboard />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
