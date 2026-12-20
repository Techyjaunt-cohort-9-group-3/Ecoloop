import React from "react";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";
import { useAuth } from "../context/AuthContext";
import { chevIcon, logoIcon, profileAvatarIcon } from "../assets/icons";

/** Top bar for the recycler and admin workspaces; the profile pill opens Settings. */
const WorkspaceTopbar = ({ label, onOpenSettings }) => {
  const { user } = useAuth();
  const displayName = user?.fullName?.trim() || "";

  return (
    <div className="supplier-topbar">
      <div className="supplier-topbar__left">
        <div className="supplier-mobile-brand">
          <img src={logoIcon} alt="EcoLoop Logo" className="brand-logo__img" />
          <span className="supplier-brand__name">EcoLoop</span>
        </div>

        <div className="eyebrow-pill supplier-pill">
          <span className="eyebrow-pill__dot" />
          <span>{label}</span>
        </div>
      </div>

      <div className="supplier-header__actions">
        <ThemeToggle />
        <NotificationBell />

        <button
          type="button"
          className="supplier-profile-pill"
          aria-label="Open account settings"
          title={displayName || "Account settings"}
          onClick={onOpenSettings}
        >
          <img
            src={profileAvatarIcon}
            alt=""
            aria-hidden="true"
            className="supplier-profile-pill__avatar"
          />
          <img
            src={chevIcon}
            alt=""
            aria-hidden="true"
            className="supplier-profile-pill__chev"
          />
        </button>
      </div>
    </div>
  );
};

export default WorkspaceTopbar;
