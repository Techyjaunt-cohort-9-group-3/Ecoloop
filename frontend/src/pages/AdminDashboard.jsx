import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import SupplierSidebar from "../components/SupplierSidebar";
import { useAuth } from "../context/AuthContext";
import AdminOverview from "./admin/AdminOverview";
import AdminUsers from "./admin/AdminUsers";
import AdminListings from "./admin/AdminListings";
import AdminCollections from "./admin/AdminCollections";
import AdminInterests from "./admin/AdminInterests";
import AdminRewards from "./admin/AdminRewards";
import SettingsPage from "./SettingsPage";
import {
  clockIcon,
  dashboardIcon,
  leafIcon,
  listIcon,
  squareIcon,
  starIcon,
} from "../assets/icons";
import "../styles/supplier.css";
import "../styles/workspace.css";

const ADMIN_NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: dashboardIcon },
  { id: "users", label: "Users", icon: squareIcon },
  { id: "listings", label: "Listings", icon: listIcon },
  { id: "collections", label: "Collections", icon: clockIcon },
  { id: "interests", label: "Recycler interests", icon: leafIcon },
  { id: "rewards", label: "Rewards ledger", icon: starIcon },
];

const SECTIONS = {
  users: AdminUsers,
  listings: AdminListings,
  collections: AdminCollections,
  interests: AdminInterests,
  rewards: AdminRewards,
};

/** Admin console: platform metrics, moderation and the reward ledger. */
const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/auth?mode=login", { replace: true });
  };

  const openSettings = () => setActiveTab("settings");

  const renderContent = () => {
    if (activeTab === "settings") {
      return <SettingsPage onBack={() => setActiveTab("overview")} />;
    }
    const Section = SECTIONS[activeTab];
    if (Section) {
      return <Section onOpenSettings={openSettings} />;
    }
    return <AdminOverview onNavigate={setActiveTab} onOpenSettings={openSettings} />;
  };

  return (
    <div className="supplier-layout">
      <SupplierSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
        navItems={ADMIN_NAV_ITEMS}
      />
      <main className="supplier-main">{renderContent()}</main>
    </div>
  );
};

export default AdminDashboard;
