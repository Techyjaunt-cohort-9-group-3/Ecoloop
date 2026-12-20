import React, { useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import NotificationBell from "../components/NotificationBell";
import { LoadingState } from "../components/AsyncState";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import { logoIcon } from "../assets/icons";
import "../styles/settings.css";

const MIN_PASSWORD_LENGTH = 6;

const PROVIDER_LABELS = { local: "Email & password", google: "Google" };

/**
 * Account settings shared by every workspace: profile (PATCH /auth/profile),
 * password (PATCH /auth/password) and notification preference.
 */
const SettingsPage = ({ onBack }) => {
  const { user, loading, updateProfile, refreshUser } = useAuth();

  const [profile, setProfile] = useState(() => ({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    location: user?.location || "",
    notificationsEnabled: user?.notificationsEnabled !== false,
  }));
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileNotice, setProfileNotice] = useState("");

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");

  if (loading && !user) {
    return (
      <div className="supplier-content">
        <LoadingState label="Loading your account…" />
      </div>
    );
  }

  const providers = user?.authProviders?.length ? user.authProviders : ["local"];
  const hasPassword = providers.includes("local");

  const updateProfileField = (field) => (e) => {
    const value = field === "notificationsEnabled" ? e.target.checked : e.target.value;
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError("");
    setProfileNotice("");

    if (profile.fullName.trim().length < 2) {
      setProfileError("Full name must be at least 2 characters.");
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({
        fullName: profile.fullName.trim(),
        phone: profile.phone.trim(),
        location: profile.location.trim(),
        notificationsEnabled: profile.notificationsEnabled,
      });
      setProfileNotice("Profile saved.");
    } catch (err) {
      setProfileError(err?.message || "Could not save your profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordNotice("");

    if (passwords.newPassword.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(
        `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      );
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      await apiRequest("/auth/password", {
        method: "PATCH",
        body: JSON.stringify({
          currentPassword: hasPassword ? passwords.currentPassword : undefined,
          newPassword: passwords.newPassword,
        }),
      });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordNotice(
        hasPassword ? "Password updated." : "Password set. You can now log in with your email too.",
      );
      if (!hasPassword) refreshUser();
    } catch (err) {
      setPasswordError(err?.message || "Could not update your password.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="supplier-content">
      <div className="supplier-topbar">
        <div className="supplier-topbar__left">
          <div className="supplier-mobile-brand">
            <img src={logoIcon} alt="EcoLoop Logo" className="brand-logo__img" />
            <span className="supplier-brand__name">EcoLoop</span>
          </div>
        </div>

        <div className="supplier-header__actions">
          <ThemeToggle />
          <NotificationBell />
        </div>
      </div>

      <header className="supplier-welcome">
        <h1 className="create-listing-header__title">Settings</h1>
        <p className="supplier-header__subtitle">
          Manage your profile, password, and notifications.
        </p>
      </header>

      <div className="settings-grid">
        {/* Account summary */}
        <section className="listing-form-card settings-card" aria-labelledby="settings-account">
          <h2 id="settings-account" className="settings-card__title">
            Account
          </h2>
          <dl className="settings-meta">
            <div>
              <dt>Email</dt>
              <dd>{user?.email || "—"}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd className="settings-meta__capitalize">{user?.role || "Not selected"}</dd>
            </div>
            <div>
              <dt>Sign-in methods</dt>
              <dd>{providers.map((p) => PROVIDER_LABELS[p] || p).join(", ")}</dd>
            </div>
          </dl>
        </section>

        {/* Profile */}
        <form
          className="listing-form-card settings-card"
          onSubmit={handleSaveProfile}
          aria-labelledby="settings-profile"
        >
          <h2 id="settings-profile" className="settings-card__title">
            Profile
          </h2>

          <div className="auth-field">
            <label htmlFor="settings-fullname" className="auth-label">
              Full Name
            </label>
            <input
              id="settings-fullname"
              type="text"
              className="listing-input"
              value={profile.fullName}
              onChange={updateProfileField("fullName")}
              disabled={savingProfile}
              maxLength={100}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="settings-phone" className="auth-label">
              Phone
            </label>
            <input
              id="settings-phone"
              type="tel"
              className="listing-input"
              placeholder="+234…"
              value={profile.phone}
              onChange={updateProfileField("phone")}
              disabled={savingProfile}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="settings-location" className="auth-label">
              Location
            </label>
            <input
              id="settings-location"
              type="text"
              className="listing-input"
              placeholder="e.g. Yaba, Lagos"
              value={profile.location}
              onChange={updateProfileField("location")}
              disabled={savingProfile}
            />
          </div>

          <label className="auth-checkbox settings-toggle">
            <input
              type="checkbox"
              checked={profile.notificationsEnabled}
              onChange={updateProfileField("notificationsEnabled")}
              disabled={savingProfile}
            />
            <span>Send me in-app notifications about my listings and collections</span>
          </label>

          {profileError && (
            <p className="auth-error" role="alert">
              {profileError}
            </p>
          )}
          {profileNotice && (
            <p className="listing-feedback" role="status">
              {profileNotice}
            </p>
          )}

          <div className="listing-actions">
            <button type="submit" className="btn btn--green-pill" disabled={savingProfile}>
              {savingProfile ? "Saving…" : "Save Profile"}
            </button>
          </div>
        </form>

        {/* Password */}
        <form
          className="listing-form-card settings-card"
          onSubmit={handleChangePassword}
          aria-labelledby="settings-password"
        >
          <h2 id="settings-password" className="settings-card__title">
            {hasPassword ? "Change Password" : "Set a Password"}
          </h2>
          {!hasPassword && (
            <p className="settings-card__hint">
              You signed up with Google. Set a password to also log in with your email.
            </p>
          )}

          {hasPassword && (
            <div className="auth-field">
              <label htmlFor="settings-current-password" className="auth-label">
                Current Password
              </label>
              <input
                id="settings-current-password"
                type="password"
                className="listing-input"
                autoComplete="current-password"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords((prev) => ({ ...prev, currentPassword: e.target.value }))
                }
                disabled={savingPassword}
                required
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="settings-new-password" className="auth-label">
              New Password
            </label>
            <input
              id="settings-new-password"
              type="password"
              className="listing-input"
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              value={passwords.newPassword}
              onChange={(e) =>
                setPasswords((prev) => ({ ...prev, newPassword: e.target.value }))
              }
              disabled={savingPassword}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="settings-confirm-password" className="auth-label">
              Confirm New Password
            </label>
            <input
              id="settings-confirm-password"
              type="password"
              className="listing-input"
              autoComplete="new-password"
              value={passwords.confirmPassword}
              onChange={(e) =>
                setPasswords((prev) => ({ ...prev, confirmPassword: e.target.value }))
              }
              disabled={savingPassword}
              required
            />
          </div>

          {passwordError && (
            <p className="auth-error" role="alert">
              {passwordError}
            </p>
          )}
          {passwordNotice && (
            <p className="listing-feedback" role="status">
              {passwordNotice}
            </p>
          )}

          <div className="listing-actions">
            <button type="submit" className="btn btn--green-pill" disabled={savingPassword}>
              {savingPassword ? "Saving…" : hasPassword ? "Update Password" : "Set Password"}
            </button>
          </div>
        </form>
      </div>

      {onBack && (
        <div className="listing-actions settings-back">
          <button type="button" className="btn btn--dark-pill" onClick={onBack}>
            Back to Dashboard
          </button>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
