import React, { useCallback, useState } from "react";
import WorkspaceTopbar from "../../components/WorkspaceTopbar";
import { Dialog, StatusPill } from "../../components/WorkspaceUi";
import { EmptyState, LoadError, LoadingState } from "../../components/AsyncState";
import { useApi } from "../../hooks/useApi";
import { apiRequest } from "../../services/api";
import { buildQuery, formatDate, formatKg } from "../../utils/format";

const MESSAGE_MAX = 500;

const STATUS_TABS = [
  { id: "", label: "All" },
  { id: "Interested", label: "Interested" },
  { id: "Contacted", label: "Contacted" },
  { id: "Fulfilled", label: "Fulfilled" },
  { id: "Withdrawn", label: "Withdrawn" },
];

// Recyclers can edit or withdraw an interest until it is closed.
const isOpen = (interest) => !["Withdrawn", "Fulfilled"].includes(interest.status);

/**
 * The recycler's interests (GET /recycler/interests). Recyclers can edit the
 * message or withdraw; other status changes are made by an admin.
 */
const RecyclerInterests = ({ onOpenSettings, onBrowseBatches }) => {
  const [status, setStatus] = useState("");
  const { data, error, loading, reload, mutate } = useApi(
    `/recycler/interests${buildQuery({ status })}`,
  );
  const interests = data?.interests || [];

  const [editing, setEditing] = useState(null); // { id, message }
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState({ id: "", message: "" });

  const patchInterest = async (id, body) => {
    setBusyId(id);
    setActionError({ id: "", message: "" });
    try {
      const { interest } = await apiRequest(`/recycler/interests/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      // Keep the populated listing/batch details from the list response.
      mutate((prev) => ({
        ...prev,
        interests: (prev?.interests || [])
          .map((item) =>
            item._id === id
              ? {
                  ...item,
                  status: interest.status,
                  message: interest.message,
                  updatedAt: interest.updatedAt,
                }
              : item,
          )
          .filter((item) => !status || item.status === status),
      }));
      return true;
    } catch (err) {
      setActionError({ id, message: err?.message || "Could not update this interest." });
      return false;
    } finally {
      setBusyId("");
    }
  };

  const saveMessage = async (event) => {
    event.preventDefault();
    const saved = await patchInterest(editing.id, { message: editing.message.trim() });
    if (saved) setEditing(null);
  };

  const closeWithdraw = useCallback(() => setWithdrawTarget(null), []);

  const confirmWithdraw = async () => {
    const id = withdrawTarget._id;
    setWithdrawTarget(null);
    await patchInterest(id, { status: "Withdrawn" });
  };

  const renderList = () => {
    if (loading) return <LoadingState label="Loading your interests…" />;
    if (error) return <LoadError message={error} onRetry={reload} />;
    if (!interests.length) {
      return (
        <div className="available-empty">
          <EmptyState>
            {status
              ? `You have no ${status.toLowerCase()} interests.`
              : "You haven't expressed interest in any batch yet."}
          </EmptyState>
          {!status && (
            <button type="button" className="ws-btn ws-btn--primary" onClick={onBrowseBatches}>
              Browse verified batches
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="ws-cards">
        {interests.map((interest) => {
          const listing = interest.listing || {};
          const batch = interest.collectionRequest || {};
          const isEditing = editing?.id === interest._id;
          const isBusy = busyId === interest._id;

          return (
            <article key={interest._id} className="ws-card">
              <div className="ws-card__top">
                <div>
                  <h3 className="ws-card__title">
                    {listing.materialLabel || "Recyclable material"}
                  </h3>
                  <p className="ws-card__code">{listing.listingCode || "—"}</p>
                </div>
                <StatusPill status={interest.status} />
              </div>

              <dl className="ws-card__meta">
                <div>
                  <dt>Weight</dt>
                  <dd>{formatKg(batch.verifiedWeightKg ?? listing.quantityKg)}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{listing.location || "—"}</dd>
                </div>
                <div>
                  <dt>Sent</dt>
                  <dd>{formatDate(interest.createdAt)}</dd>
                </div>
                <div>
                  <dt>Last update</dt>
                  <dd>{formatDate(interest.updatedAt)}</dd>
                </div>
              </dl>

              {isEditing ? (
                <form className="ws-modal-form" onSubmit={saveMessage}>
                  <label htmlFor={`message-${interest._id}`} className="sr-only">
                    Message to the supplier
                  </label>
                  <textarea
                    id={`message-${interest._id}`}
                    className="listing-textarea"
                    maxLength={MESSAGE_MAX}
                    value={editing.message}
                    onChange={(event) =>
                      setEditing((prev) => ({ ...prev, message: event.target.value }))
                    }
                    disabled={isBusy}
                    autoFocus
                  />
                  <div className="ws-card__footer">
                    <button
                      type="button"
                      className="ws-btn"
                      onClick={() => setEditing(null)}
                      disabled={isBusy}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="ws-btn ws-btn--primary" disabled={isBusy}>
                      {isBusy ? "Saving…" : "Save message"}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="ws-card__message">
                  {interest.message || "No message sent with this interest."}
                </p>
              )}

              {actionError.id === interest._id && (
                <p className="ws-card__error" role="alert">
                  {actionError.message}
                </p>
              )}

              {isOpen(interest) && !isEditing && (
                <div className="ws-card__footer">
                  <button
                    type="button"
                    className="ws-btn"
                    onClick={() =>
                      setEditing({ id: interest._id, message: interest.message || "" })
                    }
                    disabled={isBusy}
                  >
                    Edit message
                  </button>
                  <button
                    type="button"
                    className="ws-btn ws-btn--danger"
                    onClick={() => setWithdrawTarget(interest)}
                    disabled={isBusy}
                  >
                    {isBusy ? "Updating…" : "Withdraw"}
                  </button>
                </div>
              )}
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
        <h1 className="create-listing-header__title">My interests</h1>
        <p className="supplier-header__subtitle">
          Batches you asked for. The EcoLoop team updates the status as it connects you with
          suppliers.
        </p>
      </header>

      <div className="my-listing-tabs" role="tablist" aria-label="Filter interests by status">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id || "all"}
            type="button"
            role="tab"
            aria-selected={status === tab.id}
            className={`my-listing-tab${status === tab.id ? " my-listing-tab--active" : ""}`}
            onClick={() => {
              setEditing(null);
              setStatus(tab.id);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div aria-busy={loading}>{renderList()}</div>

      {withdrawTarget && (
        <Dialog
          title="Withdraw interest?"
          description={`You will no longer be considered for ${
            withdrawTarget.listing?.listingCode || "this batch"
          }. You can express interest again later if it is still available.`}
          onClose={closeWithdraw}
        >
          <div className="listing-modal__actions ws-card__footer">
            <button type="button" className="ws-btn" onClick={closeWithdraw}>
              Keep interest
            </button>
            <button type="button" className="ws-btn ws-btn--danger" onClick={confirmWithdraw}>
              Withdraw
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
};

export default RecyclerInterests;
