import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import EcoLoopDiagram from "../components/EcoLoopDiagram";
import SupplierSidebar from "../components/SupplierSidebar";
import ThemeToggle from "../components/ThemeToggle";
import NotificationBell from "../components/NotificationBell";
import CreateWasteListing from "./CreateWasteListing";
import MyListing from "./MyListing";
import CollectionTracking from "./CollectionTracking";
import Rewards from "./Rewards";
import SettingsPage from "./SettingsPage";
import { LoadError, Skeleton } from "../components/AsyncState";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import {
  logoIcon,
  leafIcon,
  clockIcon,
  checkIcon,
  starIcon,
  wavingHandIcon,
  profileAvatarIcon,
  chevIcon,
  arrowRightIcon,
} from "../assets/icons";
import "../styles/supplier.css";

const SupplierDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [dashboardStats, setDashboardStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const loadSupplierDashboard = useCallback(async () => {
    try {
      const data = await apiRequest("/dashboard/supplier");
      setDashboardStats(data.stats || null);
      setStatsError("");
    } catch (err) {
      setStatsError(err?.message || "Could not load your dashboard.");
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Load on mount and refresh (in the background) whenever the user returns
  // to the dashboard tab, e.g. after creating a listing.
  useEffect(() => {
    if (activeTab === "dashboard") loadSupplierDashboard();
  }, [activeTab, loadSupplierDashboard]);

  const retryStats = () => {
    setStatsLoading(true);
    setStatsError("");
    loadSupplierDashboard();
  };

  const statValue = (key) =>
    dashboardStats ? String(dashboardStats[key] ?? 0) : "—";

  const overviewStats = [
    {
      id: "total",
      value: statValue("totalListings"),
      label: "Total listing",
      icon: leafIcon,
    },
    {
      id: "pending",
      value: statValue("pendingListings"),
      label: "Pending collection",
      icon: clockIcon,
    },
    {
      id: "completed",
      value: statValue("completedListings"),
      label: "Completed",
      icon: checkIcon,
    },
    {
      id: "points",
      value: statValue("pointsBalance"),
      label: "Points",
      icon: starIcon,
    },
  ];

  const displayName = user?.fullName?.trim() || "";

  const handleLogout = async () => {
    await logout();
    navigate("/auth?mode=login", { replace: true });
  };

  const renderContent = () => {
    if (activeTab === "create-listing") {
      return (
        <CreateWasteListing
          onBackToDashboard={() => setActiveTab("dashboard")}
        />
      );
    }

    if (activeTab === "my-listing") {
      return <MyListing />;
    }

    if (activeTab === "collection-requests") {
      return <CollectionTracking onBack={() => setActiveTab("dashboard")} />;
    }

    if (activeTab === "rewards") {
      return <Rewards onBack={() => setActiveTab("dashboard")} />;
    }

    if (activeTab === "settings") {
      return <SettingsPage onBack={() => setActiveTab("dashboard")} />;
    }

    return (
      <div className="supplier-content">
        {/* Top Utility Bar: SUPPLIER WORKSPACE at top-left, ThemeToggle + Bell + Profile at top-right */}
        <div className="supplier-topbar">
          <div className="supplier-topbar__left">
            <div className="supplier-mobile-brand">
              <img
                src={logoIcon}
                alt="EcoLoop Logo"
                className="brand-logo__img"
              />
              <span className="supplier-brand__name">EcoLoop</span>
            </div>

            <div className="eyebrow-pill supplier-pill">
              <span className="eyebrow-pill__dot" />
              <span>SUPPLIER WORKSPACE</span>
            </div>
          </div>

          <div className="supplier-header__actions">
            <ThemeToggle />

            <NotificationBell />

            <button
              type="button"
              className="supplier-profile-pill"
              aria-label="Open account settings"
              title="Account settings"
              onClick={() => setActiveTab("settings")}
            >
              <img
                src={profileAvatarIcon}
                alt={displayName ? `${displayName} avatar` : "Profile avatar"}
                className="supplier-profile-pill__avatar"
              />
              <img
                src={chevIcon}
                alt=""
                aria-hidden="true"
                className="supplier-profile-pill__chev"
              />
            </button>
          </div>
        </div>

        {/* Welcome Heading directly underneath SUPPLIER WORKSPACE */}
        <header className="supplier-welcome">
          <h1 className="supplier-header__title">
            <span>
              {displayName ? `Welcome back, ${displayName}!` : "Welcome back!"}
            </span>
            <img
              src={wavingHandIcon}
              alt=""
              aria-hidden="true"
              className="supplier-header__wave"
            />
          </h1>

          <p className="supplier-header__subtitle">
            Let&apos;s keep the recycling cycle going.
          </p>
        </header>

        <div className="process-divider">
          <span className="process-divider__accent" />
        </div>

        {/* Overview Cards */}
        <section
          className="supplier-overview"
          aria-label="Overview metrics"
          aria-busy={statsLoading}
        >
          <h2 className="supplier-section-title">Overview</h2>

          {statsError && (
            <LoadError message={statsError} onRetry={retryStats} />
          )}

          <div className="supplier-stats-grid">
            {overviewStats.map((stat) => (
              <article key={stat.id} className="stat-card">
                <div className="stat-card__icon-box">
                  <img
                    src={stat.icon}
                    alt=""
                    aria-hidden="true"
                    className="stat-card__icon"
                  />
                </div>
                <p className="stat-card__value">
                  {statsLoading ? <Skeleton /> : stat.value}
                </p>
                <p className="stat-card__label">{stat.label}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Dark CTA Banner + EcoLoopDiagram */}
        <section
          className="supplier-cta-banner"
          aria-label="Create waste listing callout"
        >
          <div className="supplier-cta-banner__copy">
            <div className="eyebrow-pill eyebrow-pill--dark supplier-pill--compact">
              <span className="eyebrow-pill__dot" />
              <span>YOUR NEXT STEP</span>
            </div>

            <h2 className="supplier-cta-banner__title">
              Make a bigger impact!
            </h2>

            <p className="supplier-cta-banner__desc">
              Create a new waste listing today.
            </p>

            <button
              type="button"
              className="btn btn--green-pill btn--lg"
              onClick={() => setActiveTab("create-listing")}
            >
              <span>Create Listing</span>
              <img
                src={arrowRightIcon}
                alt=""
                aria-hidden="true"
                className="btn__arrow-icon"
              />
            </button>
          </div>

          <div className="supplier-cta-banner__diagram">
            <EcoLoopDiagram />
          </div>
        </section>
      </div>
    );
  };

  return (
    <div className="supplier-layout">
      <SupplierSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
      />

      <main className="supplier-main">{renderContent()}</main>
    </div>
  );
};

export default SupplierDashboard;
