import React, { useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import { logoIcon, arrowRightIcon } from "../assets/icons";
import plasticBottlesImg from "../assets/images/plastic-bottles.png";
import cardboardBoxesImg from "../assets/images/cardboard-boxes.png";
import aluminumCansImg from "../assets/images/aluminum-cans.png";

const LISTINGS_DATA = [
  {
    id: "LST-001",
    status: "Pending",
    price: "₦ 17,500",
    title: "Plastic Bottles 50KG",
    location: "Ikeja, Lagos",
    date: "Dec 10, 2026",
    image: plasticBottlesImg,
    description:
      "Sorted clear PET water and beverage bottles, rinsed, compressed, and packed in 4 large sacks ready for collector verification.",
    theme: "pending",
  },
  {
    id: "LST-002",
    status: "Completed",
    price: "₦ 4,500",
    title: "Cardboard Boxes 30KG",
    location: "Maitama, Abuja",
    date: "Dec 03, 2026",
    image: cardboardBoxesImg,
    description:
      "Flattened dry corrugated carton boxes bundled and weighed at drop-off.",
    theme: "completed",
  },
  {
    id: "LST-003",
    status: "Active",
    price: "₦ 24,000",
    title: "Aluminum Cans 20KG",
    location: "Eleme, Port-Harcourt",
    date: "Dec 08, 2026",
    image: aluminumCansImg,
    description:
      "Clean crushed aluminium drink cans eligible for doorstep pickup (20kg+).",
    theme: "active",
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

const MyListing = () => {
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedListing, setSelectedListing] = useState(null);

  const counts = {
    All: LISTINGS_DATA.length,
    Active: LISTINGS_DATA.filter((item) => item.status === "Active").length,
    Pending: LISTINGS_DATA.filter((item) => item.status === "Pending").length,
    Completed: LISTINGS_DATA.filter((item) => item.status === "Completed")
      .length,
  };

  const tabs = [
    { key: "All", label: `All (${counts.All})` },
    { key: "Active", label: `Active (${counts.Active})` },
    { key: "Pending", label: `Pending (${counts.Pending})` },
    { key: "Completed", label: `Completed (${counts.Completed})` },
  ];

  const filteredListings =
    activeFilter === "All"
      ? LISTINGS_DATA
      : LISTINGS_DATA.filter((item) => item.status === activeFilter);

  return (
    <div className="supplier-content">
      {/* Top Bar */}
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
        </div>
      </div>

      {/* Title & Subtitle */}
      <header className="supplier-welcome">
        <h1 className="create-listing-header__title">My Listing</h1>
        <p className="supplier-header__subtitle">
          View your waste listings here.
        </p>
      </header>

      {/* Filter Tabs */}
      <div
        className="my-listing-tabs"
        role="tablist"
        aria-label="Filter waste listings"
      >
        {tabs.map((tab) => {
          const isActive = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`my-listing-tab ${
                isActive ? "my-listing-tab--active" : ""
              }`}
              onClick={() => setActiveFilter(tab.key)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Listing Rows */}
      <section className="my-listing-stack" aria-label="Waste listings">
        {filteredListings.map((item) => (
          <article key={item.id} className="my-listing-card">
            <div className="my-listing-card__left">
              <div
                className={`my-listing-card__thumb my-listing-card__thumb--${item.theme}`}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="my-listing-card__thumb-img"
                />
              </div>

              <div className="my-listing-card__info">
                <span
                  className={`my-listing-pill my-listing-pill--${item.theme}`}
                >
                  {item.status}
                </span>
                <p className="my-listing-card__price">{item.price}</p>
                <h2 className="my-listing-card__title">{item.title}</h2>
                <p className="my-listing-card__location">{item.location}</p>
              </div>
            </div>

            <button
              type="button"
              className="my-listing-card__btn"
              onClick={() => setSelectedListing(item)}
            >
              <span>View Details</span>
              <img
                src={arrowRightIcon}
                alt=""
                aria-hidden="true"
                className="listing-submit-arrow"
              />
            </button>
          </article>
        ))}
      </section>

      {/* Details Modal */}
      {selectedListing && (
        <div
          className="listing-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="listing-modal-title"
          onClick={() => setSelectedListing(null)}
        >
          <div className="listing-modal" onClick={(e) => e.stopPropagation()}>
            <div className="listing-modal__top">
              <span
                className={`my-listing-pill my-listing-pill--${selectedListing.theme}`}
              >
                {selectedListing.status}
              </span>
              <span className="listing-modal__id">{selectedListing.id}</span>
            </div>

            <h3 id="listing-modal-title" className="listing-modal__title">
              {selectedListing.title}
            </h3>
            <p className="listing-modal__price">{selectedListing.price}</p>

            <p className="listing-modal__desc">{selectedListing.description}</p>

            <div className="listing-modal__meta">
              <div>
                <strong>Location:</strong> {selectedListing.location}
              </div>
              <div>
                <strong>Scheduled Date:</strong> {selectedListing.date}
              </div>
            </div>

            <div className="listing-modal__actions">
              <button
                type="button"
                className="btn btn--dark-pill"
                onClick={() => setSelectedListing(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyListing;
