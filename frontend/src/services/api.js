// Public deployment by default; override with VITE_API_URL (see .env.example),
// e.g. http://localhost:3000/api/v1 to work against a local backend.
const DEFAULT_API_URL = "https://ecoloop-s7zv.onrender.com/api/v1";

const CONFIGURED_API_URL = (
  import.meta.env.VITE_API_URL || DEFAULT_API_URL
).replace(/\/+$/, "");

// In `vite` dev, requests go to /api/... on the dev server, which proxies them
// to CONFIGURED_API_URL (see vite.config.js), so there is no CORS in local
// development. Production builds call the API directly; the backend must list
// the site's origin in CLIENT_URL.
export const API_BASE_URL = import.meta.env.DEV
  ? new URL(CONFIGURED_API_URL, window.location.origin).pathname.replace(/\/+$/, "")
  : CONFIGURED_API_URL;

const BASE_URL = API_BASE_URL;

export const getToken = () => localStorage.getItem("ecoloop_token");

export const setToken = (token) => {
  if (token) {
    localStorage.setItem("ecoloop_token", token);
  } else {
    localStorage.removeItem("ecoloop_token");
  }
};

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}
