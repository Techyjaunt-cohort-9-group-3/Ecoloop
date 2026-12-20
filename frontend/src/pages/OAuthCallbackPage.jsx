import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../services/api";
import { getRoleDashboardPath } from "../utils/roleRoutes";
import "../styles/auth-landing.css";

/**
 * Final step of Google sign-in. The API's OAuth callback redirects here with
 * the JWT in the URL fragment (/auth/callback#token=<jwt>), which never
 * reaches any server.
 *
 * If GOOGLE_REDIRECT_URI points at this page instead of the API, Google lands
 * here first with ?code=&state= (or ?error=); those are forwarded to the API
 * callback, which exchanges the code and redirects back with #token.
 */
const OAuthCallbackPage = () => {
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();
  const handled = useRef(false);

  useEffect(() => {
    // Guard against StrictMode's double-invoked effects in development.
    if (handled.current) return;
    handled.current = true;

    const googleParams = new URLSearchParams(window.location.search);
    if (googleParams.has("code") || googleParams.has("error")) {
      window.location.replace(
        `${API_BASE_URL}/auth/oauth/google/callback${window.location.search}`,
      );
      return;
    }

    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    const failTo = (message) =>
      navigate(`/auth?mode=login&error=${encodeURIComponent(message)}`, {
        replace: true,
      });

    if (!token) {
      failTo("Google sign-in did not return a session. Please try again.");
      return;
    }

    loginWithToken(token)
      .then((data) =>
        navigate(getRoleDashboardPath(data?.user?.role), { replace: true }),
      )
      .catch((err) =>
        failTo(err?.message || "Could not complete Google sign-in."),
      );
  }, [loginWithToken, navigate]);

  return (
    <div className="auth-page auth-callback" role="status">
      <p className="auth-callback__text">Signing you in…</p>
    </div>
  );
};

export default OAuthCallbackPage;
