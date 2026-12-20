import React, { useCallback, useState } from "react";
import WorkspaceTopbar from "../../components/WorkspaceTopbar";
import { Dialog, StatusPill } from "../../components/WorkspaceUi";
import { EmptyState, LoadError, LoadingState } from "../../components/AsyncState";
import { useApi, useMaterialOptions } from "../../hooks/useApi";
import { apiRequest } from "../../services/api";
import { buildQuery, formatDate, formatKg, refId } from "../../utils/format";

const MESSAGE_MAX = 500;

/**
 * Verified batches (GET /recycler/batches) with material and location
 * filters; "Express interest" posts to /recycler/interests.
 */
const RecyclerBatches = ({ onOpenSettings, onViewInterests }) => {
  const materials = useMaterialOptions();
  const [filters, setFilters] = useState({ material: "", location: "" });
  const [locationInput, setLocationInput] = useState("");

  const batchesApi = useApi(`/recycler/batches${buildQuery(filters)}`);
  const interestsApi = useApi("/recycler/interests");

  const [target, setTarget] = useState(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [notice, setNotice] = useState("");

  const batches = batchesApi.data?.batches || [];

  // Batches the recycler already has an open (not withdrawn) interest in.
  const interestedBatchIds = new Set(
    (interestsApi.data?.interests || [])
      .filter((interest) => interest.status !== "Withdrawn")
      .map((interest) => String(refId(interest.collectionRequest))),
  );

  const applyLocation = (event) => {
    event.preventDefault();
    setFilters((prev) => ({ ...prev, location: locationInput.trim() }));
  };

  const clearFilters = () => {
    setLocationInput("");
    setFilters({ material: "", location: "" });
  };

  const openInterest = (batch) => {
    setTarget(batch);
    setMessage("");
    setSubmitError("");
  };

  const closeInterest = useCallback(() => {
    if (!submitting) setTarget(null);
  }, [submitting]);

  const submitInterest = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    try {
      const { interest } = await apiRequest("/recycler/interests", {
        method: "POST",
        body: JSON.stringify({
          collectionRequestId: target._id,
          message: message.trim(),
        }),
      });
      interestsApi.mutate((prev) => ({
        ...prev,
        interests: [interest, ...(prev?.interests || [])],
      }));
      setNotice(
        `Interest sent for ${target.listing?.listingCode || "this batch"}. The supplier has been notified.`,
      );
      setTarget(null);
    } catch (err) {
      setSubmitError(err?.message || "Could not send your interest.");
    } finally {
      setSubmitting(false);
    }
  };

  const hasFilters = Boolean(filters.material || filters.location);

  const renderBatches = () => {
    if (batchesApi.loading) {
      return <LoadingState label="Loading verified batches…" />;
    }
    if (batchesApi.error) {
      return <LoadError message={batchesApi.error} onRetry={batchesApi.reload} />;
    }
    if (!batches.length) {
      return (
        <div className="available-empty">
          <EmptyState>
            {hasFilters
              ? "No verified batches match these filters."
              : "No verified batches are available yet. Check back soon."}
          </EmptyState>
        </div>
      );
    }

    return (
      <div className="ws-cards">
        {batches.map((batch) => {
          const listing = batch.listing || {};
          const alreadyInterested = interestedBatchIds.has(String(batch._id));
          return (
            <article key={batch._id} className="ws-card">
              <div className="ws-card__top">
                <div>
                  <h3 className="ws-card__title">
                    {listing.materialLabel || "Recyclable material"}
                  </h3>
                  <p className="ws-card__code">{listing.listingCode || "—"}</p>
                </div>
                <StatusPill status="Verified" />
              </div>

              <dl className="ws-card__meta">
                <div>
                  <dt>Verified weight</dt>
                  <dd>{formatKg(batch.verifiedWeightKg ?? listing.quantityKg)}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{listing.location || batch.supplier?.location || "—"}</dd>
                </div>
                <div>
                  <dt>Supplier</dt>
                  <dd>{batch.supplier?.fullName || "—"}</dd>
                </div>
                <div>
                  <dt>Verified on</dt>
                  <dd>{formatDate(batch.verifiedAt)}</dd>
                </div>
              </dl>

              <div className="ws-card__footer">
                {alreadyInterested ? (
                  <button
                    type="button"
                    className="ws-btn"
                    onClick={onViewInterests}
                    title="You already expressed interest in this batch"
                  >
                    Interest sent · View
                  </button>
                ) : (
                  <button
                    type="button"
                    className="ws-btn ws-btn--primary"
                    onClick={() => openInterest(batch)}
                    disabled={interestsApi.loading}
                  >
                    Express interest
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="supplier-content">
      <WorkspaceTopbar label="RECYCLER WORKSPACE" onOpenSettings={onOpenSettings} />

      <header className="supplier-welcome">
        <h1 className="create-listing-header__title">Verified batches</h1>
        <p className="supplier-header__subtitle">
          Materials that collectors delivered and suppliers verified, ready for recycling.
        </p>
      </header>

      <div className="ws-filters">
        <form className="available-search" role="search" onSubmit={applyLocation}>
          <input
            type="search"
            className="available-search__input"
            placeholder="Filter by location, e.g. Yaba"
            aria-label="Filter by location"
            value={locationInput}
            onChange={(event) => setLocationInput(event.target.value)}
          />
          <button type="submit" className="ws-btn">
            Search
          </button>
        </form>

        <select
          className="available-filter-select"
          aria-label="Filter by material"
          value={filters.material}
          onChange={(event) =>
            setFilters((prev) => ({ ...prev, material: event.target.value }))
          }
        >
          <option value="">All materials</option>
          {materials.map((material) => (
            <option key={material.code} value={material.code}>
              {material.label}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button type="button" className="ws-btn" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {notice && (
        <p className="ws-notice" role="status">
          {notice}
        </p>
      )}

      <div aria-busy={batchesApi.loading}>{renderBatches()}</div>

      {target && (
        <Dialog
          title="Express interest"
          description={`${target.listing?.materialLabel || "Batch"} · ${formatKg(
            target.verifiedWeightKg ?? target.listing?.quantityKg,
          )} · ${target.listing?.listingCode || ""}`}
          onClose={closeInterest}
        >
          <form className="ws-modal-form" onSubmit={submitInterest}>
            <label htmlFor="interest-message" className="auth-label">
              Message to the supplier (optional)
            </label>
            <textarea
              id="interest-message"
              className="listing-textarea"
              maxLength={MESSAGE_MAX}
              placeholder="e.g. We can pick this up on Friday and pay on delivery."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              disabled={submitting}
              autoFocus
            />
            {submitError && (
              <p className="ws-card__error" role="alert">
                {submitError}
              </p>
            )}
            <div className="listing-modal__actions">
              <button
                type="button"
                className="ws-btn"
                onClick={closeInterest}
                disabled={submitting}
              >
                Cancel
              </button>
              <button type="submit" className="ws-btn ws-btn--primary" disabled={submitting}>
                {submitting ? "Sending…" : "Send interest"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
};

export default RecyclerBatches;
