import React, { useEffect, useId } from "react";
import { EmptyState } from "./AsyncState";
import { formatNumber } from "../utils/format";
import "../styles/workspace.css";

const STATUS_TONES = {
  // Listings
  Active: "success",
  Pending: "warning",
  Completed: "success",
  Cancelled: "danger",
  // Collections
  Available: "success",
  Accepted: "info",
  "In Progress": "info",
  Collected: "warning",
  Verified: "success",
  // Recycler interests
  Interested: "info",
  Contacted: "warning",
  Fulfilled: "success",
  Withdrawn: "neutral",
  // Reward transactions
  earned: "success",
  bonus: "info",
  redeemed: "warning",
};

/** Coloured pill for a listing, collection, interest or reward status. */
export const StatusPill = ({ status, tone, children }) => {
  const resolvedTone = tone || STATUS_TONES[status] || "neutral";
  const className =
    resolvedTone === "neutral" ? "ws-status" : `ws-status ws-status--${resolvedTone}`;
  return <span className={className}>{children ?? status}</span>;
};

/**
 * Horizontal bars for a breakdown such as kg per material.
 * `rows` is `[{ key, label, value }]`.
 */
export const BreakdownBars = ({ rows, formatValue = formatNumber, emptyText }) => {
  if (!rows.length) {
    return <EmptyState>{emptyText || "Nothing to show yet."}</EmptyState>;
  }

  const max = Math.max(...rows.map((row) => row.value));

  return (
    <ul className="ws-bars">
      {rows.map((row) => (
        <li key={row.key} className="ws-bars__row">
          <span className="ws-bars__label">{row.label}</span>
          <span className="ws-bars__track" aria-hidden="true">
            <span
              className="ws-bars__fill"
              style={{ width: `${max > 0 ? (row.value / max) * 100 : 0}%` }}
            />
          </span>
          <span className="ws-bars__value">{formatValue(row.value)}</span>
        </li>
      ))}
    </ul>
  );
};

/** Modal built on the existing .listing-modal styles; closes on Escape or a backdrop click. */
export const Dialog = ({ title, description, onClose, children }) => {
  const titleId = useId();

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="listing-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="listing-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className="listing-modal__title">
          {title}
        </h2>
        {description && <p className="listing-modal__desc">{description}</p>}
        {children}
      </div>
    </div>
  );
};
