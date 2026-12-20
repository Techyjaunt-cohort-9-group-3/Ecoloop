import React, { useState } from "react";
import { StatusPill } from "../../components/WorkspaceUi";
import { useApi } from "../../hooks/useApi";
import { buildQuery, capitalize, formatDate, formatNumber, toOptions } from "../../utils/format";
import { AdminSection, FilterSelect, ResultTable } from "./AdminSection";

const TYPE_OPTIONS = toOptions(["earned", "bonus", "redeemed"], capitalize);

/** Reward ledger from GET /admin/rewards (read-only). */
const AdminRewards = ({ onOpenSettings }) => {
  const [type, setType] = useState("");
  const api = useApi(`/admin/rewards${buildQuery({ type })}`);
  const transactions = api.data?.transactions || [];

  return (
    <AdminSection
      title="Rewards ledger"
      subtitle="Points earned for verified recycling and points redeemed for rewards."
      onOpenSettings={onOpenSettings}
      filters={
        <FilterSelect
          label="Filter by transaction type"
          allLabel="All types"
          value={type}
          options={TYPE_OPTIONS}
          onChange={setType}
        />
      }
    >
      <ResultTable
        api={api}
        rows={transactions}
        label="reward transactions"
        emptyText={type ? `No ${type} transactions.` : "No reward transactions yet."}
      >
        <thead>
          <tr>
            <th scope="col">User</th>
            <th scope="col">Type</th>
            <th scope="col">Points</th>
            <th scope="col">Description</th>
            <th scope="col">Listing</th>
            <th scope="col">Date</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => {
            // Redemptions are stored as negative points.
            const signed = Number(transaction.points) || 0;
            return (
              <tr key={transaction._id}>
                <td>
                  <span className="ws-table__primary">{transaction.user?.fullName || "—"}</span>
                  <span className="ws-table__secondary">
                    {[transaction.user?.email, transaction.user?.role && capitalize(transaction.user.role)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </td>
                <td>
                  <StatusPill status={transaction.type}>{capitalize(transaction.type)}</StatusPill>
                </td>
                <td className="ws-table__primary">
                  {signed > 0 ? "+" : ""}
                  {formatNumber(signed)}
                </td>
                <td>{transaction.description}</td>
                <td>
                  {transaction.listing?.listingCode || "—"}
                  <span className="ws-table__secondary">
                    {transaction.listing?.materialLabel || ""}
                  </span>
                </td>
                <td>{formatDate(transaction.createdAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </ResultTable>
    </AdminSection>
  );
};

export default AdminRewards;
