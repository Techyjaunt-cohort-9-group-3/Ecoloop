import React from "react";
import {
  logoIcon,
  dashboardIcon,
  createIcon,
  listIcon,
  squareIcon,
  starIcon,
  settingsIcon,
  logoutIcon,
} from "../assets/icons";

export const DEFAULT_SIDEBAR_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: dashboardIcon },
  { id: "create-listing", label: "Create listing", icon: createIcon },
  { id: "my-listing", label: "My listing", icon: listIcon },
  { id: "collection-requests", label: "Collection requests", icon: squareIcon },
  { id: "rewards", label: "Rewards", icon: starIcon },
];

const SupplierSidebar = ({
  activeTab,
  onSelectTab,
  onLogout,
  navItems = DEFAULT_SIDEBAR_ITEMS,
}) => {
  return (
    <aside className="supplier-sidebar" aria-label="Workspace navigation">
      <div className="supplier-sidebar__top">
        <div className="supplier-brand">
          <img src={logoIcon} alt="EcoLoop Logo" className="brand-logo__img" />
          <span className="supplier-brand__name">EcoLoop</span>
          {activeTab === "create-listing" && (
            <span className="supplier-brand__dot" aria-hidden="true" />
          )}
        </div>

        <span className="supplier-sidebar__section-label">WORKSPACE</span>

        <nav className="supplier-nav">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                className={`supplier-nav__item ${
                  isActive ? "supplier-nav__item--active" : ""
                }`}
                onClick={() => onSelectTab(item.id)}
              >
                <img
                  src={item.icon}
                  alt=""
                  aria-hidden="true"
                  className="supplier-nav__icon"
                />
                <span className="supplier-nav__label">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="supplier-sidebar__bottom">
        <button
          type="button"
          title="Settings"
          aria-label="Settings"
          className="supplier-nav__item"
          onClick={() => onSelectTab("settings")}
        >
          <img
            src={settingsIcon}
            alt=""
            aria-hidden="true"
            className="supplier-nav__icon"
          />
          <span className="supplier-nav__label">Settings</span>
        </button>

        <button
          type="button"
          title="Log out"
          aria-label="Log out"
          className="supplier-nav__item"
          onClick={onLogout}
        >
          <img
            src={logoutIcon}
            alt=""
            aria-hidden="true"
            className="supplier-nav__icon"
          />
          <span className="supplier-nav__label">Log out</span>
        </button>
      </div>
    </aside>
  );
};

export default SupplierSidebar;
