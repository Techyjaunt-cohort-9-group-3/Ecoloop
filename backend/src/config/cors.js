const DEFAULT_CLIENT_URL = "http://localhost:5173";

// Any port on the developer's own machine: `vite` (5173, or the next free port),
// `vite preview` (4173), 127.0.0.1 instead of localhost, and so on.
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

const normalize = (origin) => origin.trim().replace(/\/+$/, "").toLowerCase();

const escapeRegex = (text) => text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

/**
 * Exact origin, or a pattern where `*` stands for one subdomain label,
 * e.g. `https://*.vercel.app` for preview deployments.
 */
function toMatcher(entry) {
  if (!entry.includes("*")) {
    return (origin) => origin === entry;
  }
  const pattern = new RegExp(
    `^${entry.split("*").map(escapeRegex).join("[a-z0-9-]+")}$`,
  );
  return (origin) => pattern.test(origin);
}

/** CLIENT_URL entries (comma-separated), normalized: no trailing slash, lower case. */
export function getAllowedOrigins(raw = process.env.CLIENT_URL) {
  return (raw || DEFAULT_CLIENT_URL).split(",").map(normalize).filter(Boolean);
}

/** True for local development origins and for origins listed in CLIENT_URL. */
export function createOriginChecker(raw = process.env.CLIENT_URL) {
  const matchers = getAllowedOrigins(raw).map(toMatcher);
  return (origin) => {
    const value = normalize(origin);
    return LOCAL_ORIGIN.test(value) || matchers.some((matches) => matches(value));
  };
}

/**
 * Options for the `cors` middleware. The allowed request origin is echoed back
 * (with `Vary: Origin`), so several frontends can use the same API.
 */
export function corsOptions(raw = process.env.CLIENT_URL) {
  const isAllowed = createOriginChecker(raw);
  const reported = new Set();

  return {
    origin(origin, callback) {
      // No Origin header: curl, Postman, server-to-server or same-origin requests.
      if (!origin) return callback(null, true);

      if (isAllowed(origin)) return callback(null, true);

      if (!reported.has(origin)) {
        reported.add(origin);
        console.warn(
          `CORS: blocked requests from ${origin}. Add it to CLIENT_URL to allow this frontend.`,
        );
      }
      // `false` sends no CORS headers, so the browser blocks the response.
      // Passing an error instead would turn every preflight into a 500.
      return callback(null, false);
    },
    credentials: true,
    // Let browsers cache the preflight for a day instead of repeating it on every call.
    maxAge: 86400,
  };
}
