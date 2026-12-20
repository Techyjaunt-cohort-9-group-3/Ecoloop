import React, { useCallback, useEffect, useRef, useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import NotificationBell from "../components/NotificationBell";
import {
  EmptyState,
  LoadError,
  LoadingState,
} from "../components/AsyncState";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import { logoIcon } from "../assets/icons";
import mapImg from "../assets/images/map.png";

const mapStatusToStepIndex = (status = "") => {
  const normalized = String(status).toLowerCase();
  if (normalized === "collected" || normalized === "verified") return 2;
  if (normalized === "in progress" || normalized === "cancelled") return 1;
  return 0;
};

const formatTimestamp = (value, fallback) => {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
};

const buildStepsForCollection = (collection) => {
  const statusLower = String(collection.status || "").toLowerCase();
  const isVerified = statusLower === "verified";
  const recordedWeight =
    collection.verifiedWeightKg ?? collection.recordedQuantityKg;

  const acceptedStep = {
    id: "accepted",
    title: "Request Accepted",
    subtitle: formatTimestamp(
      collection.acceptedAt || collection.createdAt,
      "Collection request accepted",
    ),
  };

  if (statusLower === "cancelled") {
    return [
      acceptedStep,
      {
        id: "cancelled",
        title: "Collection Cancelled",
        subtitle: formatTimestamp(
          collection.cancelledAt,
          "The listing was returned to Active",
        ),
      },
    ];
  }

  return [
    acceptedStep,
    {
      id: "in_progress",
      title: "Collection in Progress",
      subtitle:
        statusLower === "accepted"
          ? "Awaiting pickup start"
          : formatTimestamp(collection.inProgressAt, "Collector en route"),
    },
    {
      id: "completed",
      title: isVerified ? "Collection Verified" : "Collection Completed",
      subtitle: isVerified
        ? `Verified${recordedWeight ? ` (${recordedWeight} kg)` : ""} & points credited`
        : recordedWeight
          ? `Recorded ${recordedWeight} kg — awaiting verification`
          : "Awaiting confirmation",
    },
  ];
};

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
  const { user } = useAuth();
  const [collections, setCollections] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [listLoading, setListLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [weightInput, setWeightInput] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");
  // Mirrors selectedId so a reload can keep the current selection without
  // making loadCollections depend on (and re-run for) every selection change.
  const selectedIdRef = useRef(null);

  const applySelection = (item) => {
    selectedIdRef.current = item?.id ?? null;
    setSelectedId(item?.id ?? null);
    setWeightInput(
      item?.recordedQuantityKg ? String(item.recordedQuantityKg) : "",
    );
  };

  const loadCollections = useCallback(async () => {
    try {
      const data = await apiRequest("/collections");
      const list = (
        Array.isArray(data.collectionRequests) ? data.collectionRequests : []
      ).map((item) => ({ ...item, id: item._id || item.id }));

      setCollections(list);
      applySelection(
        list.find((c) => c.id === selectedIdRef.current) || list[0] || null,
      );
      setLoadError("");
    } catch (err) {
      setLoadError(err?.message || "Could not load your collections.");
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const retryCollections = () => {
    setListLoading(true);
    setLoadError("");
    loadCollections();
  };

  const activeCollection =
    collections.find((item) => item.id === selectedId) || null;

  const timelineSteps = activeCollection
    ? buildStepsForCollection(activeCollection)
    : [];
  const activeStepIndex = mapStatusToStepIndex(activeCollection?.status);

  const statusNormalized = String(activeCollection?.status || "").toLowerCase();
  const roleNormalized = String(user?.role || "").toLowerCase();

  const handleSelectCollection = (item) => {
    applySelection(item);
    setErrorMsg("");
    setFeedbackMsg("");
  };

  const handleMoveToInProgress = async () => {
    if (!activeCollection) return;
    setSubmittingAction(true);
    setErrorMsg("");
    setFeedbackMsg("");

    try {
      await apiRequest(`/collections/${activeCollection.id}/in-progress`, {
        method: "PATCH",
      });
      setFeedbackMsg("Collection moved to In Progress.");
      await loadCollections();
    } catch (err) {
      setErrorMsg(err?.message || "Could not start collection.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleRecordWeight = async (e) => {
    e.preventDefault();
    if (!activeCollection) return;

    const numericWeight = Number(weightInput);
    if (!numericWeight || numericWeight <= 0) {
      setErrorMsg("Enter a valid collected weight in kg.");
      return;
    }

    setSubmittingAction(true);
    setErrorMsg("");
    setFeedbackMsg("");

    try {
      await apiRequest(`/collections/${activeCollection.id}/collect`, {
        method: "PATCH",
        body: JSON.stringify({ recordedQuantityKg: numericWeight }),
      });
      setFeedbackMsg(`Recorded ${numericWeight} kg as Collected.`);
      await loadCollections();
    } catch (err) {
      setErrorMsg(err?.message || "Could not record collected weight.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleVerifyCollection = async () => {
    if (!activeCollection) return;
    setSubmittingAction(true);
    setErrorMsg("");
    setFeedbackMsg("");

    try {
      const payload =
        Number(weightInput) > 0
          ? { verifiedWeightKg: Number(weightInput) }
          : {};

      await apiRequest(`/collections/${activeCollection.id}/verify`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setFeedbackMsg("Collection verified and listing completed.");
      await loadCollections();
    } catch (err) {
      setErrorMsg(err?.message || "Could not verify collection.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleCancelCollection = async () => {
    if (!activeCollection) return;
    setSubmittingAction(true);
    setErrorMsg("");
    setFeedbackMsg("");

    try {
      await apiRequest(`/collections/${activeCollection.id}/cancel`, {
        method: "PATCH",
      });
      setFeedbackMsg("Collection cancelled; listing returned to Active.");
      await loadCollections();
    } catch (err) {
      setErrorMsg(err?.message || "Could not cancel collection.");
    } finally {
      setSubmittingAction(false);
    }
  };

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

          <NotificationBell className="supplier-icon-btn available-bell-btn" />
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
            disabled={submittingAction}
          >
            <ArrowLeftIcon />
            <span>Back</span>
          </button>

          {collections.length > 1 && (
            <div className="available-filter-wrap">
              <select
                aria-label="Select collection to track"
                className="available-filter-select"
                value={selectedId || ""}
                onChange={(e) => {
                  const found = collections.find(
                    (item) => item.id === e.target.value,
                  );
                  if (found) handleSelectCollection(found);
                }}
              >
                {collections.map((item, idx) => (
                  <option key={item.id} value={item.id}>
                    {[item.listing?.listingCode, item.listing?.materialLabel]
                      .filter(Boolean)
                      .join(" · ") || `Collection #${idx + 1}`}{" "}
                    ({item.status})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="auth-error" role="alert">
            {errorMsg}
          </p>
        )}

        {feedbackMsg && (
          <p className="listing-feedback" role="status">
            {feedbackMsg}
          </p>
        )}

        {listLoading && <LoadingState label="Loading your collections…" />}

        {!listLoading && loadError && (
          <LoadError message={loadError} onRetry={retryCollections} />
        )}

        {!listLoading && !loadError && !activeCollection && (
          <EmptyState>
            {roleNormalized === "collector"
              ? "You have no collections yet. Accept an available listing to start one."
              : "No collections yet. They appear here once a collector accepts one of your listings."}
          </EmptyState>
        )}

        {!listLoading && activeCollection && (
        <div className="tracking-panel__body">
          {/* Left Vertical Timeline */}
          <div>
            <ol className="tracking-timeline">
              {timelineSteps.map((step, index) => {
                const isCurrent = index === activeStepIndex;
                const isLast = index === timelineSteps.length - 1;

                return (
                  <li key={step.id} className="tracking-step" title={step.title}>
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

            {activeCollection && (
              <div
                className="listing-modal__actions"
                style={{ marginTop: "20px" }}
              >
                {roleNormalized === "collector" &&
                  statusNormalized === "accepted" && (
                    <button
                      type="button"
                      className="btn btn--green-pill"
                      onClick={handleMoveToInProgress}
                      disabled={submittingAction}
                    >
                      Start Pickup
                    </button>
                  )}

                {roleNormalized === "collector" &&
                  (statusNormalized === "accepted" ||
                    statusNormalized === "in progress" ||
                    statusNormalized === "in_progress") && (
                    <form
                      onSubmit={handleRecordWeight}
                      style={{
                        display: "flex",
                        gap: "8px",
                        alignItems: "center",
                      }}
                    >
                      <input
                        type="number"
                        min="0.1"
                        step="any"
                        placeholder="Weight (kg)"
                        aria-label="Recorded collected weight in kg"
                        className="listing-input"
                        style={{ maxWidth: "130px" }}
                        value={weightInput}
                        onChange={(e) => setWeightInput(e.target.value)}
                        disabled={submittingAction}
                        required
                      />
                      <button
                        type="submit"
                        className="btn btn--green-pill"
                        disabled={submittingAction}
                      >
                        Record Weight
                      </button>
                    </form>
                  )}

                {roleNormalized === "supplier" &&
                  statusNormalized === "collected" && (
                    <button
                      type="button"
                      className="btn btn--green-pill"
                      onClick={handleVerifyCollection}
                      disabled={submittingAction}
                    >
                      Verify Collection
                    </button>
                  )}

                {(statusNormalized === "accepted" ||
                  statusNormalized === "in progress" ||
                  statusNormalized === "in_progress") && (
                  <button
                    type="button"
                    className="btn btn--dark-pill"
                    onClick={handleCancelCollection}
                    disabled={submittingAction}
                  >
                    Cancel Collection
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Illustrated Tracking Graphic (decorative) */}
          <div className="tracking-map-wrap">
            <img src={mapImg} alt="" aria-hidden="true" className="tracking-map-img" />
          </div>
        </div>
        )}
      </section>
    </div>
  );
};

export default CollectionTracking;
