import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import EcoLoopDiagram from "../components/EcoLoopDiagram";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL, apiRequest } from "../services/api";
import { getRoleDashboardPath } from "../utils/roleRoutes";
import { logoIcon, googleIcon, appleIcon, facebookIcon } from "../assets/icons";
import "../styles/auth-landing.css";

const AuthPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const initialMode =
    searchParams.get("mode") === "signup" ? "signup" : "login";
  const [mode, setMode] = useState(initialMode);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  useEffect(() => {
    const queryMode =
      searchParams.get("mode") === "signup" ? "signup" : "login";
    setMode(queryMode);
    // The Google OAuth callback redirects here with ?error=<message> on failure.
    setErrorMsg(searchParams.get("error") || "");
    setInfoMsg("");
  }, [searchParams]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg("");
    setInfoMsg("");
    setSearchParams({ mode: nextMode });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setSubmitting(true);

    try {
      const response =
        mode === "login"
          ? await login({ email: email.trim(), password, rememberMe })
          : await register({
              fullName: fullName.trim(),
              email: email.trim(),
              password,
              rememberMe,
            });

      const resolvedUser = response?.user || response?.data?.user;
      navigate(getRoleDashboardPath(resolvedUser?.role), { replace: true });
    } catch (err) {
      setErrorMsg(
        err?.message ||
          (mode === "login"
            ? "Could not log in. Check your details and try again."
            : "Could not create account. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg("");
    setInfoMsg("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg("Enter your email address above, then select Forgot Password.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: trimmedEmail }),
      });
      setInfoMsg(
        data.message ||
          "If an account with that email exists, a reset link has been sent.",
      );
    } catch (err) {
      setErrorMsg(
        err?.message || "Could not send a reset link. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg("");
    setInfoMsg("");
    setSubmitting(true);

    const googleAuthUrl = `${API_BASE_URL}/auth/oauth/google`;
    try {
      // Probe first: when Google OAuth isn't configured the API answers with a
      // JSON error instead of a redirect, and we'd rather show that inline.
      const probe = await fetch(googleAuthUrl, { redirect: "manual" });
      if (probe.type !== "opaqueredirect") {
        const data = await probe.json().catch(() => ({}));
        throw new Error(
          data.message || "Google sign-in is not available right now.",
        );
      }
      // Full-page redirect: Google returns via the API to /auth/callback.
      window.location.assign(googleAuthUrl);
    } catch (err) {
      setErrorMsg(err?.message || "Google sign-in is not available right now.");
      setSubmitting(false);
    }
  };

  const handleUnavailableFeature = (label) => {
    setInfoMsg(`${label} is not available yet on the backend.`);
  };

  return (
    <div className="auth-page">
      <div className="container auth-page__grid">
        {/* Left Dark Brand Panel */}
        <aside className="auth-brand-panel">
          <Link to="/" className="brand-logo brand-logo--light">
            <img
              src={logoIcon}
              alt="EcoLoop Logo"
              className="brand-logo__img"
            />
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

        {/* Right Form Card */}
        <section className="auth-card" aria-label="Authentication form">
          <h2 className="auth-card__title">
            {mode === "login" ? "Login" : "Sign Up"}
          </h2>

          {/* Mode Switcher */}
          <div className="auth-tabs" role="tablist" aria-label="Auth mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-tab ${mode === "login" ? "auth-tab--active" : ""}`}
              onClick={() => switchMode("login")}
              disabled={submitting}
            >
              {mode === "login" && <span className="auth-tab__dot" />}
              <span>Login</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={`auth-tab ${mode === "signup" ? "auth-tab--active" : ""}`}
              onClick={() => switchMode("signup")}
              disabled={submitting}
            >
              {mode === "signup" && <span className="auth-tab__dot" />}
              <span>Sign Up</span>
            </button>
          </div>

          {errorMsg && (
            <p className="auth-error" role="alert">
              {errorMsg}
            </p>
          )}

          {infoMsg && (
            <p className="auth-info" role="status">
              {infoMsg}
            </p>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === "signup" && (
              <div className="auth-field">
                <label htmlFor="auth-fullname" className="auth-label">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  className="auth-input"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email" className="auth-label">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                className="auth-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password" className="auth-label">
                Password
              </label>
              <div className="auth-password-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  className="auth-input auth-input--password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  required
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={submitting}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {mode === "login" && (
              <div className="auth-options">
                <label className="auth-checkbox">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={submitting}
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  className="auth-link auth-inline-btn"
                  onClick={handleForgotPassword}
                  disabled={submitting}
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={submitting}
            >
              {submitting
                ? mode === "login"
                  ? "Logging in..."
                  : "Creating account..."
                : mode === "login"
                  ? "Login"
                  : "Sign Up"}
            </button>
          </form>

          <div className="auth-divider">
            <span>or continue with</span>
          </div>

          <div className="auth-social-row">
            <button
              type="button"
              className="auth-social-btn"
              onClick={handleGoogleSignIn}
              disabled={submitting}
            >
              <img src={googleIcon} alt="" aria-hidden="true" />
              <span>Google</span>
            </button>

            <button
              type="button"
              className="auth-social-btn"
              onClick={() => handleUnavailableFeature("Apple sign-in")}
              disabled={submitting}
            >
              <img src={appleIcon} alt="" aria-hidden="true" />
              <span>Apple</span>
            </button>

            <button
              type="button"
              className="auth-social-btn"
              onClick={() => handleUnavailableFeature("Facebook sign-in")}
              disabled={submitting}
            >
              <img src={facebookIcon} alt="" aria-hidden="true" />
              <span>Facebook</span>
            </button>
          </div>

          <p className="auth-switch-copy">
            {mode === "login" ? (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  className="auth-inline-btn"
                  onClick={() => switchMode("signup")}
                  disabled={submitting}
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  className="auth-inline-btn"
                  onClick={() => switchMode("login")}
                  disabled={submitting}
                >
                  Login
                </button>
              </>
            )}
          </p>
        </section>
      </div>
    </div>
  );
};

export default AuthPage;
