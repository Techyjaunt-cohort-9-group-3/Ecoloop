import React, { useState } from "react";
import WorkspaceTopbar from "../../components/WorkspaceTopbar";
import { EmptyState, LoadError, LoadingState } from "../../components/AsyncState";

/** Page frame shared by the admin list views. */
export const AdminSection = ({
  title,
  subtitle,
  onOpenSettings,
  filters,
  notice,
  error,
  children,
}) => (
  <div className="supplier-content">
    <WorkspaceTopbar label="ADMIN CONSOLE" onOpenSettings={onOpenSettings} />

    <header className="supplier-welcome">
      <h1 className="create-listing-header__title">{title}</h1>
      {subtitle && <p className="supplier-header__subtitle">{subtitle}</p>}
    </header>

    {filters && <div className="ws-filters">{filters}</div>}

    {notice && (
      <p className="ws-notice" role="status">
        {notice}
      </p>
    )}
    {error && <LoadError message={error} />}

    {children}
  </div>
);

/** Loading, error, empty or the table for one `useApi` result. */
export const ResultTable = ({ api, rows, emptyText, label, children }) => {
  if (api.loading) return <LoadingState label={`Loading ${label}…`} />;
  if (api.error) return <LoadError message={api.error} onRetry={api.reload} />;
  if (!rows.length) {
    return (
      <div className="available-empty">
        <EmptyState>{emptyText}</EmptyState>
      </div>
    );
  }
  return (
    <div className="ws-table-wrap" aria-busy={api.loading}>
      <table className="ws-table">{children}</table>
    </div>
  );
};

/** Dropdown filter with an "All" option; `options` is `[{ value, label }]`. */
export const FilterSelect = ({ label, allLabel, value, options, onChange }) => (
  <select
    className="available-filter-select"
    aria-label={label}
    value={value}
    onChange={(event) => onChange(event.target.value)}
  >
    <option value="">{allLabel}</option>
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

/** Text filter applied on Enter or the Search button (one request per search). */
export const SearchFilter = ({ label, placeholder, onSearch }) => {
  const [text, setText] = useState("");
  return (
    <form
      className="available-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(text.trim());
      }}
    >
      <input
        type="search"
        className="available-search__input"
        aria-label={label}
        placeholder={placeholder}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          // Clearing the box with its ✕ button resets the search straight away.
          if (!event.target.value) onSearch("");
        }}
      />
      <button type="submit" className="ws-btn">
        Search
      </button>
    </form>
  );
};
