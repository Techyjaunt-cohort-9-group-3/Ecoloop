import React, { useCallback, useState } from "react";
import { Dialog, StatusPill } from "../../components/WorkspaceUi";
import { useAuth } from "../../context/AuthContext";
import { useApi } from "../../hooks/useApi";
import { apiRequest } from "../../services/api";
import { buildQuery, capitalize, formatDate, formatKg, formatNumber, toOptions } from "../../utils/format";
import { AdminSection, FilterSelect, ResultTable, SearchFilter } from "./AdminSection";

const ROLE_OPTIONS = toOptions(["supplier", "collector", "recycler", "admin"], capitalize);
const ACTIVE_OPTIONS = [
  { value: "true", label: "Active" },
  { value: "false", label: "Deactivated" },
];

/** GET /admin/users with activate/deactivate via PATCH /admin/users/:id/status. */
const AdminUsers = ({ onOpenSettings }) => {
  const { user: currentUser } = useAuth();
  const [filters, setFilters] = useState({ role: "", isActive: "", search: "" });
  const api = useApi(`/admin/users${buildQuery(filters)}`);
  const users = api.data?.users || [];

  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const updateFilter = (name) => (value) => setFilters((prev) => ({ ...prev, [name]: value }));

  const setActive = async (target, isActive) => {
    setBusyId(target.id);
    setActionError("");
    try {
      const { user } = await apiRequest(`/admin/users/${target.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      });
      api.mutate((prev) => ({
        ...prev,
        users: (prev?.users || []).map((item) => (item.id === user.id ? user : item)),
      }));
    } catch (err) {
      setActionError(`${target.fullName}: ${err?.message || "Could not update this account."}`);
    } finally {
      setBusyId("");
    }
  };

  const closeDialog = useCallback(() => setDeactivateTarget(null), []);

  const confirmDeactivate = () => {
    const target = deactivateTarget;
    setDeactivateTarget(null);
    setActive(target, false);
  };

  const hasFilters = Boolean(filters.role || filters.isActive || filters.search);

  return (
    <AdminSection
      title="Users"
      subtitle="Everyone on EcoLoop. Deactivated accounts can't sign in."
      onOpenSettings={onOpenSettings}
      error={actionError}
      filters={
        <>
          <SearchFilter
            label="Search users"
            placeholder="Search by name or email"
            onSearch={updateFilter("search")}
          />
          <FilterSelect
            label="Filter by role"
            allLabel="All roles"
            value={filters.role}
            options={ROLE_OPTIONS}
            onChange={updateFilter("role")}
          />
          <FilterSelect
            label="Filter by account status"
            allLabel="Any status"
            value={filters.isActive}
            options={ACTIVE_OPTIONS}
            onChange={updateFilter("isActive")}
          />
        </>
      }
    >
      <ResultTable
        api={api}
        rows={users}
        label="users"
        emptyText={hasFilters ? "No users match these filters." : "No users yet."}
      >
        <thead>
          <tr>
            <th scope="col">User</th>
            <th scope="col">Role</th>
            <th scope="col">Contact</th>
            <th scope="col">Points</th>
            <th scope="col">Recycled</th>
            <th scope="col">Joined</th>
            <th scope="col">Status</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const isSelf = String(user.id) === String(currentUser?.id);
            const isBusy = busyId === user.id;
            return (
              <tr key={user.id}>
                <td>
                  <span className="ws-table__primary">{user.fullName}</span>
                  <span className="ws-table__secondary">{user.email}</span>
                </td>
                <td>{user.role ? capitalize(user.role) : "Not selected"}</td>
                <td>
                  {user.phone || "—"}
                  <span className="ws-table__secondary">{user.location || ""}</span>
                </td>
                <td>{formatNumber(user.pointsBalance)}</td>
                <td>{formatKg(user.totalRecycledKg ?? 0)}</td>
                <td>{formatDate(user.createdAt)}</td>
                <td>
                  <StatusPill tone={user.isActive ? "success" : "danger"}>
                    {user.isActive ? "Active" : "Deactivated"}
                  </StatusPill>
                </td>
                <td>
                  <div className="ws-table__actions">
                    {user.isActive ? (
                      <button
                        type="button"
                        className="ws-btn ws-btn--danger"
                        onClick={() => setDeactivateTarget(user)}
                        disabled={isBusy || isSelf}
                        title={isSelf ? "You can't deactivate your own account" : undefined}
                      >
                        {isBusy ? "Updating…" : "Deactivate"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="ws-btn"
                        onClick={() => setActive(user, true)}
                        disabled={isBusy}
                      >
                        {isBusy ? "Updating…" : "Activate"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </ResultTable>

      {deactivateTarget && (
        <Dialog
          title={`Deactivate ${deactivateTarget.fullName}?`}
          description={`${deactivateTarget.email} will lose access straight away and won't be able to log in until you activate the account again.`}
          onClose={closeDialog}
        >
          <div className="listing-modal__actions ws-card__footer">
            <button type="button" className="ws-btn" onClick={closeDialog}>
              Cancel
            </button>
            <button type="button" className="ws-btn ws-btn--danger" onClick={confirmDeactivate}>
              Deactivate
            </button>
          </div>
        </Dialog>
      )}
    </AdminSection>
  );
};

export default AdminUsers;
