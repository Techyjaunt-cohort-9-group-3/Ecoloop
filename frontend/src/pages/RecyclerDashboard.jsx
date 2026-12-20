import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import SupplierSidebar from "../components/SupplierSidebar";
import { useAuth } from "../context/AuthContext";
import RecyclerOverview from "./recycler/RecyclerOverview";
import RecyclerBatches from "./recycler/RecyclerBatches";
import RecyclerInterests from "./recycler/RecyclerInterests";
import SettingsPage from "./SettingsPage";
import { dashboardIcon, leafIcon, listIcon } from "../assets/icons";
import "../styles/supplier.css";
import "../styles/workspace.css";

const RECYCLER_NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: dashboardIcon },
  { id: "batches", label: "Verified batches", icon: listIcon },
  { id: "interests", label: "My interests", icon: leafIcon },
];

/** Recycler workspace: overview, verified batches, my interests and settings. */
const RecyclerDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/auth?mode=login", { replace: true });
  };

  const openSettings = () => setActiveTab("settings");

  const renderContent = () => {
    switch (activeTab) {
      case "batches":
        return (
          <RecyclerBatches
            onOpenSettings={openSettings}
            onViewInterests={() => setActiveTab("interests")}
          />
        );
      case "interests":
        return (
          <RecyclerInterests
            onOpenSettings={openSettings}
            onBrowseBatches={() => setActiveTab("batches")}
          />
        );
      case "settings":
        return <SettingsPage onBack={() => setActiveTab("dashboard")} />;
      default:
        return <RecyclerOverview onNavigate={setActiveTab} onOpenSettings={openSettings} />;
    }
  };

  return (
    <div className="supplier-layout">
      <SupplierSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
        navItems={RECYCLER_NAV_ITEMS}
      />
      <main className="supplier-main">{renderContent()}</main>
    </div>
  );
};

export default RecyclerDashboard;
