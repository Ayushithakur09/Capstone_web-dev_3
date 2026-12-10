// Thin fetch wrapper for the Wayfarer API. Adds the JWT, parses JSON and turns failures into ApiError.
// In development Vite proxies /api to the backend (see vite.config.js).
// For a deployed frontend, set VITE_API_URL (for example https://wayfarer-api.onrender.com/api).
// const BASE = "https://capstone-web-dev-3-wt6t.onrender.com";
// const BASE = "http://localhost:5000/api";
const BASE = "https://capstone-web-dev-3-new-project.onrender.com/api";
const TOKEN_KEY = 'wayfarer_token';

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t) => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
};

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors; // { field: message } for form validation
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the backend is running.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message || 'Something went wrong. Please try again.', data?.errors);
  return data;
}
