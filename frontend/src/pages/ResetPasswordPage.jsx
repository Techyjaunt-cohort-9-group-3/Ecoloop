import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import EcoLoopDiagram from "../components/EcoLoopDiagram";
import { apiRequest } from "../services/api";
import { logoIcon } from "../assets/icons";
import "../styles/auth-landing.css";

const MIN_PASSWORD_LENGTH = 6;

/**
 * Landing page for the emailed reset link: /reset-password?token=<token>
 */
const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    token ? "" : "This reset link is invalid. Request a new one from the login page.",
  );
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (password.length < MIN_PASSWORD_LENGTH) {
      setErrorMsg(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
    } catch (err) {
      setErrorMsg(err?.message || "Could not reset your password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="container auth-page__grid">
        <aside className="auth-brand-panel">
          <Link to="/" className="brand-logo brand-logo--light">
            <img src={logoIcon} alt="EcoLoop Logo" className="brand-logo__img" />
            <span className="brand-logo__text">EcoLoop</span>
          </Link>

          <div className="eyebrow-pill eyebrow-pill--dark">
            <span className="eyebrow-pill__dot" />
            <span>THE RECYCLING LOOP</span>
          </div>

          <h1 className="auth-brand-panel__title">
            Together for
            <br />a cleaner planet
          </h1>

          <div className="auth-brand-panel__diagram">
            <EcoLoopDiagram />
          </div>
        </aside>

        <section className="auth-card" aria-label="Reset password form">
          <h2 className="auth-card__title">Reset Password</h2>

          {errorMsg && (
            <p className="auth-error" role="alert">
              {errorMsg}
            </p>
          )}

          {done ? (
            <>
              <p className="auth-info" role="status">
                Your password has been reset. You can now log in with your new
                password.
              </p>
              <button
                type="button"
                className="auth-submit-btn"
                onClick={() => navigate("/auth?mode=login", { replace: true })}
              >
                Go to Login
              </button>
            </>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="reset-password" className="auth-label">
                  New Password
                </label>
                <div className="auth-password-wrap">
                  <input
                    id="reset-password"
                    type={showPassword ? "text" : "password"}
                    className="auth-input auth-input--password"
                    placeholder="Enter a new password"
                    autoComplete="new-password"
                    minLength={MIN_PASSWORD_LENGTH}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting || !token}
                    required
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={submitting || !token}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="reset-password-confirm" className="auth-label">
                  Confirm Password
                </label>
                <input
                  id="reset-password-confirm"
                  type={showPassword ? "text" : "password"}
                  className="auth-input"
                  placeholder="Re-enter the new password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={submitting || !token}
                  required
                />
              </div>

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={submitting || !token}
              >
                {submitting ? "Resetting..." : "Reset Password"}
              </button>
            </form>
          )}

          <p className="auth-switch-copy">
            Remembered it?{" "}
            <Link to="/auth?mode=login" className="auth-inline-btn">
              Back to Login
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
