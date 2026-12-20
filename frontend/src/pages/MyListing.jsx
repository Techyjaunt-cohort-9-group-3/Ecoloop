import React, { useCallback, useEffect, useRef, useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import NotificationBell from "../components/NotificationBell";
import {
  EmptyState,
  LoadError,
  LoadingState,
} from "../components/AsyncState";
import { apiRequest } from "../services/api";
import { logoIcon, arrowRightIcon } from "../assets/icons";
import plasticBottlesImg from "../assets/images/plastic-bottles.png";
import cardboardBoxesImg from "../assets/images/cardboard-boxes.png";
import aluminumCansImg from "../assets/images/aluminum-cans.png";

// Stock photo per material, used when a listing has no uploaded image.
const getFallbackImageByMaterial = (raw = "") => {
  const value = String(raw).toLowerCase();
  if (value.includes("cardboard")) return cardboardBoxesImg;
  if (value.includes("can") || value.includes("alu")) return aluminumCansImg;
  return plasticBottlesImg;
};

const formatDateLabel = (isoDate) => {
  if (!isoDate) return "—";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return String(isoDate);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(parsed);
};

const formatInputDate = (isoDate) => {
  if (!isoDate) return "";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
};

const normalizeListing = (raw) => {
  const status = raw.status || "Active";
  const theme = status.toLowerCase();
  const unit = (raw.unit || "KG").toUpperCase();
  const qty = raw.quantityKg ?? raw.quantity ?? "";
  const label = raw.materialLabel || raw.material || "Waste Listing";
  const title = raw.title || (qty !== "" ? `${label} ${qty}${unit}` : label);

  const numericPrice =
    typeof raw.estimatedPriceNaira === "number"
      ? raw.estimatedPriceNaira
      : Number(raw.estimatedPriceNaira) || 0;

  return {
    id: raw.listingCode || raw._id || raw.id || "LST-ITEM",
    apiId: raw._id || raw.listingCode || raw.id,
    status,
    price: raw.price || `₦ ${numericPrice.toLocaleString("en-NG")}`,
    rawPrice: numericPrice,
    title,
    location: raw.location || "—",
    date: raw.date || formatDateLabel(raw.collectionDate),
    rawDate: formatInputDate(raw.collectionDate),
    quantityKg: qty,
    image:
      raw.imageUrl ||
      raw.image ||
      getFallbackImageByMaterial(raw.material || label),
    description: raw.description || "",
    theme,
  };
};

const MyListing = () => {
  const [activeFilter, setActiveFilter] = useState("All");
  const [listings, setListings] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [serverCounts, setServerCounts] = useState(null);
  const latestRequest = useRef(0);
  const [selectedListing, setSelectedListing] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    quantity: "",
    location: "",
    collectionDate: "",
    description: "",
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusNotice, setStatusNotice] = useState("");

  const fetchListings = useCallback(async (filterKey) => {
    // Ignore responses that arrive after a newer request (fast tab switching).
    const requestId = ++latestRequest.current;
    const query =
      filterKey && filterKey !== "All"
        ? `?status=${encodeURIComponent(filterKey)}`
        : "";

    try {
      const data = await apiRequest(`/listings/my${query}`);
      if (requestId !== latestRequest.current) return;

      const items = Array.isArray(data.listings) ? data.listings : [];
      setListings(items.map(normalizeListing));
      setServerCounts(data.counts || null);
      setLoadError("");
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setLoadError(err?.message || "Could not load your listings.");
    } finally {
      if (requestId === latestRequest.current) setListLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings(activeFilter);
  }, [activeFilter, fetchListings]);

  const selectFilter = (key) => {
    if (key === activeFilter) return;
    setListLoading(true);
    setLoadError("");
    setActiveFilter(key);
  };

  const retryListings = () => {
    setListLoading(true);
    setLoadError("");
    fetchListings(activeFilter);
  };

  const tabs = ["All", "Active", "Pending", "Completed"].map((key) => ({
    key,
    label: serverCounts ? `${key} (${serverCounts[key] ?? 0})` : key,
  }));

  const openModalForListing = (item) => {
    setSelectedListing(item);
    setIsEditing(false);
    setStatusNotice("");
    setErrorMsg("");
    setEditForm({
      quantity: item.quantityKg ?? "",
      location: item.location === "—" ? "" : item.location,
      collectionDate: item.rawDate || "",
      description: item.description || "",
    });
  };

  const closeModal = () => {
    setSelectedListing(null);
    setIsEditing(false);
    setStatusNotice("");
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!selectedListing) return;
    setActionLoading(true);
    setErrorMsg("");
    setStatusNotice("");

    try {
      await apiRequest(`/listings/${selectedListing.apiId}`, {
        method: "PATCH",
        body: JSON.stringify({
          quantity: Number(editForm.quantity),
          location: editForm.location.trim(),
          collectionDate: editForm.collectionDate || undefined,
          description: editForm.description.trim(),
        }),
      });
      setIsEditing(false);
      setStatusNotice("Listing updated.");
      await fetchListings(activeFilter);
    } catch (err) {
      setErrorMsg(err?.message || "Could not update listing.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelListing = async () => {
    if (!selectedListing) return;
    setActionLoading(true);
    setErrorMsg("");
    setStatusNotice("");

    try {
      await apiRequest(`/listings/${selectedListing.apiId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "Cancelled" }),
      });
      setStatusNotice("Listing marked as Cancelled.");
      await fetchListings(activeFilter);
    } catch (err) {
      setErrorMsg(err?.message || "Could not cancel listing.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!selectedListing) return;
    setActionLoading(true);
    setErrorMsg("");
    setStatusNotice("");

    try {
      await apiRequest(`/listings/${selectedListing.apiId}`, {
        method: "DELETE",
      });
      closeModal();
      await fetchListings(activeFilter);
    } catch (err) {
      setErrorMsg(err?.message || "Could not delete listing.");
    } finally {
      setActionLoading(false);
    }
  };

  const canModifyOrDelete =
    selectedListing &&
    (selectedListing.status === "Active" ||
      selectedListing.status === "Cancelled");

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

          <NotificationBell />
        </div>
      </div>

      {/* Title & Subtitle */}
      <header className="supplier-welcome">
        <h1 className="create-listing-header__title">My Listing</h1>
        <p className="supplier-header__subtitle">
          View your waste listings here.
        </p>
      </header>

      {errorMsg && !selectedListing && (
        <p className="auth-error" role="alert">
          {errorMsg}
        </p>
      )}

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
              onClick={() => selectFilter(tab.key)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Listing Rows */}
      <section
        className="my-listing-stack"
        aria-label="Waste listings"
        aria-busy={listLoading}
      >
        {listLoading && <LoadingState label="Loading your listings…" />}

        {!listLoading && loadError && (
          <LoadError message={loadError} onRetry={retryListings} />
        )}

        {!listLoading && !loadError && listings.length === 0 && (
          <EmptyState>
            {activeFilter === "All"
              ? "You haven't created any listings yet."
              : `You have no ${activeFilter.toLowerCase()} listings.`}
          </EmptyState>
        )}

        {!listLoading && !loadError && listings.map((item) => (
          <article key={item.apiId} className="my-listing-card">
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
              onClick={() => openModalForListing(item)}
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
          onClick={closeModal}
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

            {errorMsg && (
              <p className="auth-error" role="alert">
                {errorMsg}
              </p>
            )}

            {statusNotice && (
              <p className="listing-feedback" role="status">
                {statusNotice}
              </p>
            )}

            {isEditing ? (
              <form className="auth-form" onSubmit={handleSaveEdit}>
                <div className="auth-field">
                  <label htmlFor="edit-qty" className="auth-label">
                    Quantity (kg)
                  </label>
                  <input
                    id="edit-qty"
                    type="number"
                    min="0.1"
                    step="any"
                    className="listing-input"
                    value={editForm.quantity}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        quantity: e.target.value,
                      }))
                    }
                    disabled={actionLoading}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="edit-location" className="auth-label">
                    Location
                  </label>
                  <input
                    id="edit-location"
                    type="text"
                    className="listing-input"
                    value={editForm.location}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        location: e.target.value,
                      }))
                    }
                    disabled={actionLoading}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="edit-date" className="auth-label">
                    Preferred Collection Date
                  </label>
                  <input
                    id="edit-date"
                    type="date"
                    className="listing-input"
                    value={editForm.collectionDate}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        collectionDate: e.target.value,
                      }))
                    }
                    disabled={actionLoading}
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="edit-desc" className="auth-label">
                    Description
                  </label>
                  <textarea
                    id="edit-desc"
                    className="listing-textarea"
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    disabled={actionLoading}
                  />
                </div>

                <div className="listing-modal__actions">
                  <button
                    type="submit"
                    className="btn btn--green-pill"
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Saving..." : "Save Changes"}
                  </button>
                  <button
                    type="button"
                    className="btn btn--dark-pill"
                    onClick={() => setIsEditing(false)}
                    disabled={actionLoading}
                  >
                    Cancel Edit
                  </button>
                </div>
              </form>
            ) : (
              <>
                <p className="listing-modal__desc">
                  {selectedListing.description}
                </p>

                <div className="listing-modal__meta">
                  <div>
                    <strong>Location:</strong> {selectedListing.location}
                  </div>
                  <div>
                    <strong>Scheduled Date:</strong> {selectedListing.date}
                  </div>
                </div>

                <div className="listing-modal__actions">
                  {selectedListing.status === "Active" && (
                    <button
                      type="button"
                      className="btn btn--green-pill"
                      onClick={() => setIsEditing(true)}
                      disabled={actionLoading}
                    >
                      Edit
                    </button>
                  )}

                  {selectedListing.status === "Active" && (
                    <button
                      type="button"
                      className="btn btn--dark-pill"
                      onClick={handleCancelListing}
                      disabled={actionLoading}
                    >
                      Cancel Listing
                    </button>
                  )}

                  {canModifyOrDelete && (
                    <button
                      type="button"
                      className="btn btn--dark-pill"
                      onClick={handleDeleteListing}
                      disabled={actionLoading}
                    >
                      {actionLoading ? "Deleting..." : "Delete"}
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn--dark-pill"
                    onClick={closeModal}
                    disabled={actionLoading}
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MyListing;
