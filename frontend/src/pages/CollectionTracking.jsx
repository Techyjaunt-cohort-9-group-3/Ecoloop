import React, { useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import { logoIcon } from "../assets/icons";
import mapImg from "../assets/images/map.png";

const TRACKING_STEPS = [
  {
    id: "accepted",
    title: "Request Accepted",
    subtitle: "Nov 26th, 2026. 9:00AM",
  },
  {
    id: "in_progress",
    title: "Collection in Progress",
    subtitle: "Arriving at Your Location",
  },
  {
    id: "completed",
    title: "Collection Completed",
    subtitle: "Awaiting Confirmation",
  },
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

const ArrowLeftIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const CheckBadgeIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#ffffff"
    strokeWidth="2.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const CollectionTracking = ({ onBack }) => {
  // Default to index 1 ("Collection in Progress") matching the design
  const [activeStepIndex, setActiveStepIndex] = useState(1);

  return (
    <div className="supplier-content collection-tracking-page">
      {/* Header */}
      <div className="available-header">
        <div>
          <div
            className="supplier-mobile-brand"
            style={{ marginBottom: "10px" }}
          >
            <img
              src={logoIcon}
              alt="EcoLoop Logo"
              className="brand-logo__img"
            />
            <span className="supplier-brand__name">EcoLoop</span>
          </div>

          <h1 className="available-header__title">Collection Tracking</h1>
          <p className="available-header__subtitle">
            Track your waste pick-up live!
          </p>
        </div>

        <div className="supplier-header__actions">
          <ThemeToggle />

          <button
            type="button"
            className="supplier-icon-btn available-bell-btn"
            aria-label="Notifications"
          >
            <MonochromeBellIcon />
          </button>
        </div>
      </div>

      {/* Main White Card */}
      <section
        className="tracking-panel"
        aria-label="Collection pickup progress"
      >
        <div className="tracking-panel__top">
          <button
            type="button"
            className="listing-detail-back"
            onClick={onBack}
          >
            <ArrowLeftIcon />
            <span>Back</span>
          </button>
        </div>

        <div className="tracking-panel__body">
          {/* Left 3-Step Vertical Timeline */}
          <ol className="tracking-timeline">
            {TRACKING_STEPS.map((step, index) => {
              const isCurrent = index === activeStepIndex;
              const isLast = index === TRACKING_STEPS.length - 1;

              return (
                <li
                  key={step.id}
                  className="tracking-step"
                  onClick={() => setActiveStepIndex(index)}
                  title="Click to preview status stage"
                >
                  <div className="tracking-step__marker-col">
                    <span
                      className={`tracking-step__dot ${
                        isCurrent
                          ? "tracking-step__dot--active"
                          : "tracking-step__dot--done"
                      }`}
                    >
                      {isCurrent ? (
                        <span className="tracking-step__dot-core" />
                      ) : (
                        <CheckBadgeIcon />
                      )}
                    </span>

                    {!isLast && <span className="tracking-step__line" />}
                  </div>

                  <div className="tracking-step__copy">
                    <h2 className="tracking-step__title">{step.title}</h2>
                    <p className="tracking-step__subtitle">{step.subtitle}</p>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Right Illustrated Tracking Graphic */}
          <div className="tracking-map-wrap">
            <img
              src={mapImg}
              alt="Waste collection pickup route map"
              className="tracking-map-img"
            />
          </div>
        </div>
      </section>
    </div>
  );
};

export default CollectionTracking;
