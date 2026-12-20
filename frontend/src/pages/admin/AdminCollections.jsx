import React, { useCallback, useState } from "react";
import { Dialog, StatusPill } from "../../components/WorkspaceUi";
import { useApi, useMaterialOptions } from "../../hooks/useApi";
import { apiRequest } from "../../services/api";
import { buildQuery, formatDate, formatKg, formatNumber, toOptions } from "../../utils/format";
import { AdminSection, FilterSelect, ResultTable } from "./AdminSection";

const STATUS_OPTIONS = toOptions([
  "Accepted",
  "In Progress",
  "Collected",
  "Verified",
  "Cancelled",
]);
const NOTES_MAX = 500;

// Fields verify/cancel change; the row keeps its populated listing/supplier/collector.
const LIFECYCLE_FIELDS = [
  "status",
  "verifiedWeightKg",
  "pointsAwarded",
  "verifiedAt",
  "cancelledAt",
  "notes",
  "updatedAt",
];

const canVerify = (collection) => collection.status === "Collected";
const canCancel = (collection) => ["Accepted", "In Progress"].includes(collection.status);

/** The weight that matters at this stage, with where it came from. */
const weightOf = (collection) => {
  if (collection.verifiedWeightKg != null) {
    return { kg: collection.verifiedWeightKg, source: "verified" };
  }
  if (collection.recordedQuantityKg != null) {
    return { kg: collection.recordedQuantityKg, source: "recorded by collector" };
  }
  return { kg: collection.listing?.quantityKg, source: "listed" };
};

const latestDate = (collection) =>
  collection.verifiedAt ||
  collection.cancelledAt ||
  collection.collectedAt ||
  collection.inProgressAt ||
  collection.acceptedAt ||
  collection.createdAt;

/**
 * GET /admin/collections. Admins can verify a Collected pickup or cancel an
 * Accepted / In Progress one through the shared /collections endpoints.
 */
const AdminCollections = ({ onOpenSettings }) => {
  const materials = useMaterialOptions();
  const [filters, setFilters] = useState({ status: "", material: "" });
  const api = useApi(`/admin/collections${buildQuery(filters)}`);
  const collections = api.data?.collections || [];

  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  // { mode: "verify" | "cancel", collection, weight, notes }
  const [dialog, setDialog] = useState(null);

  const updateFilter = (name) => (value) => setFilters((prev) => ({ ...prev, [name]: value }));

  const closeDialog = useCallback(() => setDialog(null), []);

  const openVerify = (collection) =>
    setDialog({
      mode: "verify",
      collection,
      weight: String(weightOf(collection).kg ?? ""),
      notes: "",
    });

  const openCancel = (collection) => setDialog({ mode: "cancel", collection, weight: "", notes: "" });

  const submitDialog = async (event) => {
    event.preventDefault();
    const { mode, collection, weight, notes } = dialog;
    const label = collection.listing?.listingCode || "Collection";
    const body =
      mode === "verify"
        ? { verifiedWeightKg: Number(weight), notes: notes.trim() || undefined }
        : { notes: notes.trim() || undefined };

    setDialog(null);
    setBusyId(collection._id);
    setActionError("");
    setNotice("");
    try {
      const { collectionRequest } = await apiRequest(`/collections/${collection._id}/${mode}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      const changes = Object.fromEntries(
        LIFECYCLE_FIELDS.map((field) => [field, collectionRequest[field]]),
      );
      api.mutate((prev) => ({
        ...prev,
        collections: (prev?.collections || []).map((item) =>
          item._id === collection._id ? { ...item, ...changes } : item,
        ),
      }));
      setNotice(
        mode === "verify"
          ? `${label} verified at ${formatKg(changes.verifiedWeightKg)}; ${formatNumber(
              changes.pointsAwarded,
            )} points awarded to the supplier.`
          : `${label} cancelled. The listing is open for collectors again.`,
      );
    } catch (err) {
      setActionError(`${label}: ${err?.message || `Could not ${mode} this collection.`}`);
    } finally {
      setBusyId("");
    }
  };

  const hasFilters = Boolean(filters.status || filters.material);
  const weightValid = dialog?.mode !== "verify" || Number(dialog.weight) > 0;

  return (
    <AdminSection
      title="Collections"
      subtitle="Every pickup from acceptance to verification."
      onOpenSettings={onOpenSettings}
      notice={notice}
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
        </>
      }
    >
      <ResultTable
        api={api}
        rows={collections}
        label="collections"
        emptyText={hasFilters ? "No collections match these filters." : "No collections yet."}
      >
        <thead>
          <tr>
            <th scope="col">Listing</th>
            <th scope="col">Supplier</th>
            <th scope="col">Collector</th>
            <th scope="col">Weight</th>
            <th scope="col">Status</th>
            <th scope="col">Last change</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {collections.map((collection) => {
            const isBusy = busyId === collection._id;
            const weight = weightOf(collection);
            return (
              <tr key={collection._id}>
                <td>
                  <span className="ws-table__primary">
                    {collection.listing?.listingCode || "—"}
                  </span>
                  <span className="ws-table__secondary">
                    {collection.listing?.materialLabel || ""}
                  </span>
                </td>
                <td>
                  {collection.supplier?.fullName || "—"}
                  <span className="ws-table__secondary">{collection.supplier?.email || ""}</span>
                </td>
                <td>
                  {collection.collector?.fullName || "—"}
                  <span className="ws-table__secondary">{collection.collector?.email || ""}</span>
                </td>
                <td>
                  {formatKg(weight.kg)}
                  <span className="ws-table__secondary">{weight.source}</span>
                </td>
                <td>
                  <StatusPill status={collection.status} />
                  {collection.status === "Verified" && (
                    <span className="ws-table__secondary">
                      {formatNumber(collection.pointsAwarded)} pts
                    </span>
                  )}
                </td>
                <td>{formatDate(latestDate(collection))}</td>
                <td>
                  <div className="ws-table__actions">
                    {canVerify(collection) && (
                      <button
                        type="button"
                        className="ws-btn ws-btn--primary"
                        onClick={() => openVerify(collection)}
                        disabled={isBusy}
                      >
                        {isBusy ? "Updating…" : "Verify"}
                      </button>
                    )}
                    {canCancel(collection) && (
                      <button
                        type="button"
                        className="ws-btn ws-btn--danger"
                        onClick={() => openCancel(collection)}
                        disabled={isBusy}
                      >
                        {isBusy ? "Updating…" : "Cancel"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </ResultTable>

      {dialog && (
        <Dialog
          title={
            dialog.mode === "verify"
              ? `Verify ${dialog.collection.listing?.listingCode || "collection"}`
              : `Cancel ${dialog.collection.listing?.listingCode || "collection"}?`
          }
          description={
            dialog.mode === "verify"
              ? "Confirm the weight that was delivered. Points are awarded to the supplier at the listing's per-kg rate."
              : "The collector is released and the listing goes back to Active so another collector can take it."
          }
          onClose={closeDialog}
        >
          <form className="ws-modal-form" onSubmit={submitDialog}>
            {dialog.mode === "verify" && (
              <>
                <label htmlFor="verify-weight" className="auth-label">
                  Verified weight (kg)
                </label>
                <input
                  id="verify-weight"
                  type="number"
                  className="listing-input"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={dialog.weight}
                  onChange={(event) =>
                    setDialog((prev) => ({ ...prev, weight: event.target.value }))
                  }
                  required
                  autoFocus
                />
              </>
            )}
            <label htmlFor="collection-notes" className="auth-label">
              Notes (optional)
            </label>
            <textarea
              id="collection-notes"
              className="listing-textarea"
              maxLength={NOTES_MAX}
              value={dialog.notes}
              onChange={(event) => setDialog((prev) => ({ ...prev, notes: event.target.value }))}
              autoFocus={dialog.mode === "cancel"}
            />
            <div className="listing-modal__actions">
              <button type="button" className="ws-btn" onClick={closeDialog}>
                Back
              </button>
              <button
                type="submit"
                className={`ws-btn ${dialog.mode === "verify" ? "ws-btn--primary" : "ws-btn--danger"}`}
                disabled={!weightValid}
              >
                {dialog.mode === "verify" ? "Verify collection" : "Cancel collection"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </AdminSection>
  );
};

export default AdminCollections;
