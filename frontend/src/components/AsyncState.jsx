import React from "react";

/**
 * Shared UI for data that comes from the API: a spinner while loading,
 * an error with a retry action, and an empty-state message.
 */
export const LoadingState = ({ label = "Loading…", inline = false }) => (
  <div
    className={`loading-state${inline ? " loading-state--inline" : ""}`}
    role="status"
    aria-live="polite"
  >
    <span className="loading-state__spinner" aria-hidden="true" />
    <span>{label}</span>
  </div>
);

export const LoadError = ({ message, onRetry }) => (
  <div className="load-error" role="alert">
    <p>{message || "Something went wrong while loading."}</p>
    {onRetry && (
      <button type="button" className="load-error__retry" onClick={onRetry}>
        Try again
      </button>
    )}
  </div>
);

export const EmptyState = ({ children }) => (
  <p className="empty-state">{children}</p>
);

/** Inline shimmer used in place of a value (e.g. a stat number) while loading. */
export const Skeleton = () => <span className="skeleton" aria-hidden="true" />;
