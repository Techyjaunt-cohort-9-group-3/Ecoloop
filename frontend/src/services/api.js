// The app always calls the API on its own origin. That path is proxied to the
// real API by the Vite dev server and `vite preview` (vite.config.js, target:
// VITE_API_URL) and by Vercel in production (vercel.json), so the browser never
// makes a cross-origin request and CORS can't block it.
export const API_BASE_URL = "/api/v1";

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
