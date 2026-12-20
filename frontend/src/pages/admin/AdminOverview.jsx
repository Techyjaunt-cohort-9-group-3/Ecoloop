import React from "react";
import WorkspaceTopbar from "../../components/WorkspaceTopbar";
import { BreakdownBars } from "../../components/WorkspaceUi";
import { LoadError, LoadingState, Skeleton } from "../../components/AsyncState";
import { useApi } from "../../hooks/useApi";
import { capitalize, formatKg, formatNumber } from "../../utils/format";
import {
  checkIcon,
  clockIcon,
  dashboardIcon,
  leafIcon,
  listIcon,
  squareIcon,
  starIcon,
  settingsIcon,
} from "../../assets/icons";

const ROLE_ORDER = ["supplier", "collector", "recycler", "admin"];
const LISTING_ORDER = ["Active", "Pending", "Completed", "Cancelled"];
const COLLECTION_ORDER = [
  "Accepted",
  "In Progress",
  "Collected",
  "Verified",
  "Cancelled",
];

/** Counts object → bar rows, in a fixed order with any unknown keys last. */
const toRows = (counts = {}, order = [], label = (key) => key) => {
  const keys = [...order, ...Object.keys(counts).filter((key) => !order.includes(key))];
  return keys
    .filter((key) => counts[key])
    .map((key) => ({ key, label: label(key), value: counts[key] }));
};

/** Platform metrics from GET /admin/overview. */
const AdminOverview = ({ onNavigate, onOpenSettings }) => {
  const { data, error, loading, reload } = useApi("/admin/overview");
  const metrics = data?.metrics || null;

  const value = (raw, format = formatNumber) => (metrics ? format(raw ?? 0) : "—");

  const cards = [
    { id: "users", value: value(metrics?.users.total), label: "Total Users", icon: squareIcon, tab: "users" },
    { id: "active", value: value(metrics?.users.active), label: "Active Users", icon: checkIcon, tab: "users" },
    { id: "listings", value: value(metrics?.listings.total), label: "Listings", icon: listIcon, tab: "listings" },
    { id: "flagged", value: value(metrics?.listings.flagged), label: "Flagged Listings", icon: settingsIcon, tab: "listings" },
    { id: "collections", value: value(metrics?.collections.total), label: "Collections", icon: clockIcon, tab: "collections" },
    {
      id: "completion",
      value: value(metrics?.collections.completionRatePercent, (n) => `${formatNumber(n, { maximumFractionDigits: 1 })}%`),
      label: "Completion Rate",
      icon: dashboardIcon,
      tab: "collections",
    },
    { id: "kg", value: value(metrics?.recycling.totalVerifiedKg, formatKg), label: "Verified Recycling", icon: leafIcon, tab: "collections" },
    { id: "interests", value: value(metrics?.recyclerInterestsCount), label: "Recycler Interests", icon: starIcon, tab: "interests" },
  ];

  const rewardRows = (metrics?.rewards.byType || []).map((row) => ({
    key: row._id,
    label: `${capitalize(row._id || "other")} (${formatNumber(row.count)})`,
    value: row.totalPoints,
  }));

  const breakdowns = [
    {
      id: "roles",
      title: "Users by role",
      rows: toRows(metrics?.users.byRole, ROLE_ORDER, capitalize),
    },
    {
      id: "listing-status",
      title: "Listings by status",
      rows: toRows(metrics?.listings.byStatus, LISTING_ORDER),
    },
    {
      id: "collection-status",
      title: "Collections by status",
      rows: toRows(metrics?.collections.byStatus, COLLECTION_ORDER),
    },
    {
      id: "rewards",
      title: `Reward points by type · ${formatNumber(metrics?.recycling.totalPointsAwarded)} awarded`,
      rows: rewardRows,
      formatValue: (points) => `${formatNumber(points)} pts`,
    },
  ];

  return (
    <div className="supplier-content">
      <WorkspaceTopbar label="ADMIN CONSOLE" onOpenSettings={onOpenSettings} />

      <header className="supplier-welcome">
        <h1 className="create-listing-header__title">Platform overview</h1>
        <p className="supplier-header__subtitle">
          Activity across suppliers, collectors and recyclers.
        </p>
      </header>

      <section className="supplier-overview" aria-label="Platform metrics" aria-busy={loading}>
        {error && <LoadError message={error} onRetry={reload} />}

        <div className="supplier-stats-grid">
          {cards.map((card) => (
            <button
              key={card.id}
              type="button"
              className="stat-card ws-stat-link"
              onClick={() => onNavigate(card.tab)}
              aria-label={`${card.label}: ${loading ? "loading" : card.value}. Open ${card.tab}.`}
            >
              <div className="stat-card__icon-box">
                <img src={card.icon} alt="" aria-hidden="true" className="stat-card__icon" />
              </div>
              <p className="stat-card__value">{loading ? <Skeleton /> : card.value}</p>
              <p className="stat-card__label">{card.label}</p>
            </button>
          ))}
        </div>
      </section>

      <div className="ws-breakdown-grid ws-section">
        {breakdowns.map((breakdown) => (
          <section
            key={breakdown.id}
            className="listing-form-card ws-card"
            aria-labelledby={`breakdown-${breakdown.id}`}
          >
            <h2 id={`breakdown-${breakdown.id}`} className="ws-section__title">
              {breakdown.title}
            </h2>
            {loading ? (
              <LoadingState inline />
            ) : (
              !error && (
                <BreakdownBars
                  rows={breakdown.rows}
                  formatValue={breakdown.formatValue}
                  emptyText="No activity yet."
                />
              )
            )}
          </section>
        ))}
      </div>
    </div>
  );
};

export default AdminOverview;
