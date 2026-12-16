import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import EcoLoopDiagram from "../components/EcoLoopDiagram";
import SupplierSidebar from "../components/SupplierSidebar";
import ThemeToggle from "../components/ThemeToggle";
import CreateWasteListing from "./CreateWasteListing";
import MyListing from "./MyListing";
import CollectionTracking from "./CollectionTracking";
import Rewards from "./Rewards";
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

const OVERVIEW_STATS = [
  { id: "total", value: "12", label: "Total listing", icon: leafIcon },
  { id: "pending", value: "5", label: "Pending collection", icon: clockIcon },
  { id: "completed", value: "5", label: "Completed", icon: checkIcon },
  { id: "points", value: "850", label: "Points", icon: starIcon },
];

const MonochromeBellIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const SupplierDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("ecoloop_role");
    navigate("/auth?mode=login");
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
      return (
        <Rewards
          points={850}
          onBack={() => setActiveTab("dashboard")}
        />
      );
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

            <button
              type="button"
              className="supplier-icon-btn"
              aria-label="Notifications"
            >
              <MonochromeBellIcon />
            </button>

            <button
              type="button"
              className="supplier-profile-pill"
              aria-label="Profile menu"
            >
              <img
                src={profileAvatarIcon}
                alt="Adebola avatar"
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
            <span>Welcome back, Adebola!</span>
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
        <section className="supplier-overview" aria-label="Overview metrics">
          <h2 className="supplier-section-title">Overview</h2>

          <div className="supplier-stats-grid">
            {OVERVIEW_STATS.map((stat) => (
              <article key={stat.id} className="stat-card">
                <div className="stat-card__icon-box">
                  <img
                    src={stat.icon}
                    alt=""
                    aria-hidden="true"
                    className="stat-card__icon"
                  />
                </div>
                <p className="stat-card__value">{stat.value}</p>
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
