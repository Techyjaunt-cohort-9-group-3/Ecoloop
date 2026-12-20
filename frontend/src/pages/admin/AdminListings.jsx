import React, { useCallback, useState } from "react";
import { Dialog, StatusPill } from "../../components/WorkspaceUi";
import { useApi, useMaterialOptions } from "../../hooks/useApi";
import { apiRequest } from "../../services/api";
import { buildQuery, formatDate, formatKg, toOptions } from "../../utils/format";
import { AdminSection, FilterSelect, ResultTable } from "./AdminSection";

const STATUS_OPTIONS = toOptions(["Active", "Pending", "Completed", "Cancelled"]);
const FLAG_OPTIONS = [
  { value: "true", label: "Flagged" },
  { value: "false", label: "Not flagged" },
];
const REASON_MAX = 300;

// Fields PATCH /admin/listings/:id/flag changes; the rest of the row keeps its populated refs.
const MODERATION_FIELDS = ["isFlagged", "flagReason", "flaggedAt", "status", "updatedAt"];

/** GET /admin/listings with flag/unflag via PATCH /admin/listings/:id/flag. */
const AdminListings = ({ onOpenSettings }) => {
  const materials = useMaterialOptions();
  const [filters, setFilters] = useState({ status: "", material: "", isFlagged: "" });
  const api = useApi(`/admin/listings${buildQuery(filters)}`);
  const listings = api.data?.listings || [];

  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");
  const [flagTarget, setFlagTarget] = useState(null);
  const [flagForm, setFlagForm] = useState({ reason: "", deactivate: false });

  const updateFilter = (name) => (value) => setFilters((prev) => ({ ...prev, [name]: value }));

  const moderate = async (listing, body) => {
    setBusyId(listing._id);
    setActionError("");
    try {
      const { listing: updated } = await apiRequest(`/admin/listings/${listing._id}/flag`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      const changes = Object.fromEntries(MODERATION_FIELDS.map((field) => [field, updated[field]]));
      api.mutate((prev) => ({
        ...prev,
        listings: (prev?.listings || []).map((item) =>
          item._id === listing._id ? { ...item, ...changes } : item,
        ),
      }));
      return true;
    } catch (err) {
      setActionError(`${listing.listingCode}: ${err?.message || "Could not update this listing."}`);
      return false;
    } finally {
      setBusyId("");
    }
  };

  const openFlag = (listing) => {
    setFlagTarget(listing);
    setFlagForm({ reason: "", deactivate: false });
  };

  const closeFlag = useCallback(() => setFlagTarget(null), []);

  const submitFlag = async (event) => {
    event.preventDefault();
    const target = flagTarget;
    setFlagTarget(null);
    await moderate(target, {
      isFlagged: true,
      reason: flagForm.reason.trim(),
      deactivate: target.status === "Active" && flagForm.deactivate,
    });
  };

  const hasFilters = Boolean(filters.status || filters.material || filters.isFlagged);

  return (
    <AdminSection
      title="Listings"
      subtitle="Review supplier listings and flag anything that breaks the rules. Suppliers are notified when a listing is flagged."
      onOpenSettings={onOpenSettings}
      error={actionError}
      filters={
        <>
          <FilterSelect
            label="Filter by status"
            allLabel="All statuses"
            value={filters.status}
            options={STATUS_OPTIONS}
            onChange={updateFilter("status")}
          />
          <FilterSelect
            label="Filter by material"
            allLabel="All materials"
            value={filters.material}
            options={materials.map((m) => ({ value: m.code, label: m.label }))}
            onChange={updateFilter("material")}
          />
          <FilterSelect
            label="Filter by moderation"
            allLabel="Flagged or not"
            value={filters.isFlagged}
            options={FLAG_OPTIONS}
            onChange={updateFilter("isFlagged")}
          />
        </>
      }
    >
      <ResultTable
        api={api}
        rows={listings}
        label="listings"
        emptyText={hasFilters ? "No listings match these filters." : "No listings yet."}
      >
        <thead>
          <tr>
            <th scope="col">Listing</th>
            <th scope="col">Supplier</th>
            <th scope="col">Quantity</th>
            <th scope="col">Location</th>
            <th scope="col">Status</th>
            <th scope="col">Moderation</th>
            <th scope="col">Created</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {listings.map((listing) => {
            const isBusy = busyId === listing._id;
            return (
              <tr key={listing._id}>
                <td>
                  <span className="ws-table__primary">{listing.listingCode}</span>
                  <span className="ws-table__secondary">{listing.materialLabel}</span>
                </td>
                <td>
                  {listing.supplier?.fullName || "—"}
                  <span className="ws-table__secondary">{listing.supplier?.email || ""}</span>
                </td>
                <td>{formatKg(listing.quantityKg)}</td>
                <td>{listing.location || "—"}</td>
                <td>
                  <StatusPill status={listing.status} />
                </td>
                <td>
                  {listing.isFlagged ? (
                    <>
                      <StatusPill tone="danger">Flagged</StatusPill>
                      <span className="ws-table__secondary">
                        {listing.flagReason || "No reason given"}
                      </span>
                    </>
                  ) : (
                    <span className="ws-table__secondary">—</span>
                  )}
                </td>
                <td>{formatDate(listing.createdAt)}</td>
                <td>
                  <div className="ws-table__actions">
                    {listing.isFlagged ? (
                      <button
                        type="button"
                        className="ws-btn"
                        onClick={() => moderate(listing, { isFlagged: false })}
                        disabled={isBusy}
                      >
                        {isBusy ? "Updating…" : "Unflag"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="ws-btn ws-btn--danger"
                        onClick={() => openFlag(listing)}
                        disabled={isBusy}
                      >
                        {isBusy ? "Updating…" : "Flag"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </ResultTable>

      {flagTarget && (
        <Dialog
          title={`Flag ${flagTarget.listingCode}?`}
          description={`${flagTarget.materialLabel} · ${formatKg(flagTarget.quantityKg)} from ${
            flagTarget.supplier?.fullName || "this supplier"
          }. The supplier will see your reason.`}
          onClose={closeFlag}
        >
          <form className="ws-modal-form" onSubmit={submitFlag}>
            <label htmlFor="flag-reason" className="auth-label">
              Reason
            </label>
            <textarea
              id="flag-reason"
              className="listing-textarea"
              maxLength={REASON_MAX}
              placeholder="e.g. Photo doesn't match the material listed."
              value={flagForm.reason}
              onChange={(event) =>
                setFlagForm((prev) => ({ ...prev, reason: event.target.value }))
              }
              autoFocus
            />
            {flagTarget.status === "Active" && (
              <label className="auth-checkbox settings-toggle">
                <input
                  type="checkbox"
                  checked={flagForm.deactivate}
                  onChange={(event) =>
                    setFlagForm((prev) => ({ ...prev, deactivate: event.target.checked }))
                  }
                />
                <span>Also take the listing down (marks it Cancelled)</span>
              </label>
            )}
            <div className="listing-modal__actions">
              <button type="button" className="ws-btn" onClick={closeFlag}>
                Cancel
              </button>
              <button type="submit" className="ws-btn ws-btn--danger">
                Flag listing
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </AdminSection>
  );
};

export default AdminListings;
