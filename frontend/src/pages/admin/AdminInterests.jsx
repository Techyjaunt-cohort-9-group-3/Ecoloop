import React, { useState } from "react";
import { StatusPill } from "../../components/WorkspaceUi";
import { useApi } from "../../hooks/useApi";
import { apiRequest } from "../../services/api";
import { buildQuery, formatDate, formatKg, toOptions } from "../../utils/format";
import { AdminSection, FilterSelect, ResultTable } from "./AdminSection";

const STATUSES = ["Interested", "Contacted", "Fulfilled", "Withdrawn"];
const STATUS_OPTIONS = toOptions(STATUSES);

/**
 * All recycler interests (GET /recycler/interests as admin). Changing the
 * status (PATCH /recycler/interests/:id) notifies the recycler.
 */
const AdminInterests = ({ onOpenSettings }) => {
  const [status, setStatus] = useState("");
  const api = useApi(`/recycler/interests${buildQuery({ status })}`);
  const interests = api.data?.interests || [];

  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");

  const changeStatus = async (interest, nextStatus) => {
    if (nextStatus === interest.status) return;
    setBusyId(interest._id);
    setActionError("");
    try {
      const { interest: updated } = await apiRequest(`/recycler/interests/${interest._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      api.mutate((prev) => ({
        ...prev,
        interests: (prev?.interests || []).map((item) =>
          item._id === interest._id
            ? { ...item, status: updated.status, updatedAt: updated.updatedAt }
            : item,
        ),
      }));
    } catch (err) {
      setActionError(
        `${interest.listing?.listingCode || "Interest"}: ${err?.message || "Could not update the status."}`,
      );
    } finally {
      setBusyId("");
    }
  };

  return (
    <AdminSection
      title="Recycler interests"
      subtitle="Recyclers asking for verified batches. Move each one along as you connect them with the supplier; the recycler is notified of every change."
      onOpenSettings={onOpenSettings}
      error={actionError}
      filters={
        <FilterSelect
          label="Filter by status"
          allLabel="All statuses"
          value={status}
          options={STATUS_OPTIONS}
          onChange={setStatus}
        />
      }
    >
      <ResultTable
        api={api}
        rows={interests}
        label="interests"
        emptyText={status ? `No ${status.toLowerCase()} interests.` : "No recycler interests yet."}
      >
        <thead>
          <tr>
            <th scope="col">Recycler</th>
            <th scope="col">Batch</th>
            <th scope="col">Message</th>
            <th scope="col">Sent</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {interests.map((interest) => {
            const isBusy = busyId === interest._id;
            const listing = interest.listing || {};
            return (
              <tr key={interest._id}>
                <td>
                  <span className="ws-table__primary">{interest.recycler?.fullName || "—"}</span>
                  <span className="ws-table__secondary">
                    {[interest.recycler?.email, interest.recycler?.phone].filter(Boolean).join(" · ")}
                  </span>
                </td>
                <td>
                  {listing.listingCode || "—"}
                  <span className="ws-table__secondary">
                    {listing.materialLabel || ""}
                    {listing.materialLabel ? " · " : ""}
                    {formatKg(interest.collectionRequest?.verifiedWeightKg ?? listing.quantityKg)}
                  </span>
                </td>
                <td>
                  <span className="ws-table__secondary">{interest.message || "—"}</span>
                </td>
                <td>{formatDate(interest.createdAt)}</td>
                <td>
                  <div className="ws-table__actions">
                    <StatusPill status={interest.status} />
                    <select
                      className="available-filter-select"
                      aria-label={`Change status for ${interest.recycler?.fullName || "this recycler"}'s interest in ${listing.listingCode || "this batch"}`}
                      value={interest.status}
                      onChange={(event) => changeStatus(interest, event.target.value)}
                      disabled={isBusy}
                    >
                      {STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </ResultTable>
    </AdminSection>
  );
};

export default AdminInterests;
