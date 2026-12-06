import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import EcoLoopDiagram from "../components/EcoLoopDiagram";
import { logoIcon, googleIcon, appleIcon, facebookIcon } from "../assets/icons";
import "../styles/auth-landing.css";

const AuthPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialMode =
    searchParams.get("mode") === "signup" ? "signup" : "login";
  const [mode, setMode] = useState(initialMode);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const queryMode =
      searchParams.get("mode") === "signup" ? "signup" : "login";
    setMode(queryMode);
  }, [searchParams]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setSearchParams({ mode: nextMode });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Placeholder flow until auth API / AuthContext wiring is connected
    navigate("/select-role", {
      state: { email, fullName: mode === "signup" ? fullName : undefined },
    });
  };

  const handleSocialAuth = (provider) => {
    navigate("/select-role", { state: { provider } });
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
            >
              {mode === "signup" && <span className="auth-tab__dot" />}
              <span>Sign Up</span>
            </button>
          </div>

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
                  required
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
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
                  />
                  <span>Remember me</span>
                </label>
                <a href="#forgot-password" className="auth-link">
                  Forgot Password?
                </a>
              </div>
            )}

            <button type="submit" className="auth-submit-btn">
              {mode === "login" ? "Login" : "Sign Up"}
            </button>
          </form>

          <div className="auth-divider">
            <span>or continue with</span>
          </div>

          <div className="auth-social-row">
            <button
              type="button"
              className="auth-social-btn"
              onClick={() => handleSocialAuth("google")}
            >
              <img src={googleIcon} alt="" aria-hidden="true" />
              <span>Google</span>
            </button>

            <button
              type="button"
              className="auth-social-btn"
              onClick={() => handleSocialAuth("apple")}
            >
              <img src={appleIcon} alt="" aria-hidden="true" />
              <span>Apple</span>
            </button>

            <button
              type="button"
              className="auth-social-btn"
              onClick={() => handleSocialAuth("facebook")}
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
