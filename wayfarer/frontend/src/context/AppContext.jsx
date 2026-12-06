import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from '../utils/api.js';
import { today } from '../utils/db.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const EMPTY = { users: [], destinations: [], packages: [], reviews: [], bookings: [], trips: [], saved: [], occupancy: [] };
const json = (method, body) => ({ method, body });

// The pages read `db.<collection>` exactly as before, but the data now comes from the API.
// `GET /api/bootstrap` returns everything the current user may see; it is re-fetched after every change.
// Every action returns { ok, error?, errors?, ... } instead of throwing, so pages just check `res.ok`.
export function AppProvider({ children }) {
  const [db, setDb] = useState(EMPTY);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState(null);


  const notify = useCallback((msg, kind = 'ok') => {
    setToast({ msg, kind, id: Date.now() });
    setTimeout(() => setToast((t) => (t && Date.now() - t.id >= 2800 ? null : t)), 3000);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await api('/bootstrap');
      setDb({ ...EMPTY, ...data.db });
      setUser(data.user);
      if (!data.user && getToken()) setToken(null); // token expired, or the account was blocked/deleted
      setLoadError('');
      setStatus('ready');
    } catch (e) {
      setLoadError(e.message);
      setStatus((s) => (s === 'ready' ? 'ready' : 'error'));
      if (status === 'ready') notify(e.message, 'err');
    }
  }, [notify, status]);

  useEffect(() => { refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  // Run an API call, then reload the data. Never throws.
  const act = async (path, opts, { reload = true } = {}) => {
    try {
      const data = await api(path, opts);
      if (reload) await refresh();
      return { ok: true, data };
    } catch (e) {
      if (e.status === 401 && getToken()) { setToken(null); await refresh(); } // session expired
      return { ok: false, error: e.message, errors: e.errors };
    }
  };

  // Show a success or error toast for an action result. Returns true when it worked.
  const report = (res, okMsg) => {
    notify(res.ok ? okMsg : res.error, res.ok ? 'ok' : 'err');
    return res.ok;
  };

  /* ---------------- Auth ---------------- */
  const register = async (form) => {
    try {
      const { token, user: u } = await api('/auth/register', json('POST', form));
      setToken(token);
      await refresh();
      return { ok: true, user: u };
    } catch (e) {
      return { ok: false, errors: e.errors || { form: e.message } };
    }
  };

  const login = async (email, password) => {
    try {
      const { token, user: u } = await api('/auth/login', json('POST', { email, password }));
      setToken(token);
      await refresh();
      return { ok: true, user: u };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setDb((d) => ({ ...d, bookings: [], trips: [], saved: [], users: [] })); // drop private data right away
    refresh();
  };

  const updateProfile = (patch) => act('/auth/me', json('PUT', patch));
  const changePassword = (oldPassword, newPassword) => act('/auth/password', json('PUT', { oldPassword, newPassword }), { reload: false });

  /* ---------------- Destinations, packages, users (admin / provider) ---------------- */
  const stripId = ({ id, ...rest }) => rest;
  const saveDestination = (d) => act(d.id ? `/destinations/${d.id}` : '/destinations', json(d.id ? 'PUT' : 'POST', stripId(d)));
  const deleteDestination = (id) => act(`/destinations/${id}`, json('DELETE'));
  const savePackage = (p) => act(p.id ? `/packages/${p.id}` : '/packages', json(p.id ? 'PUT' : 'POST', stripId(p)));
  const deletePackage = (id) => act(`/packages/${id}`, json('DELETE'));
  const setUserBlocked = (id, blocked) => act(`/users/${id}/block`, json('PATCH', { blocked }));
  const deleteUser = (id) => act(`/users/${id}`, json('DELETE'));

  /* ---------------- Trips & itinerary ---------------- */
  const createTrip = async (t) => {
    const res = await act('/trips', json('POST', t));
    return res.ok ? { ok: true, trip: res.data } : res;
  };
  const updateTrip = (id, patch) => act(`/trips/${id}`, json('PUT', patch));
  const deleteTrip = (id) => act(`/trips/${id}`, json('DELETE'));
  const addItem = (tripId, item) => act(`/trips/${tripId}/items`, json('POST', item));
  const updateItem = (tripId, itemId, patch) => act(`/trips/${tripId}/items/${itemId}`, json('PUT', patch));
  const deleteItem = (tripId, itemId) => act(`/trips/${tripId}/items/${itemId}`, json('DELETE'));
  // Reorder inside the same day: dir = -1 (up) or +1 (down)
  const moveItem = (tripId, itemId, dir) => act(`/trips/${tripId}/items/${itemId}/move`, json('PATCH', { dir }));

  /* ---------------- Bookings ---------------- */
  // Seats left for a departure date. `occupancy` comes from the server; the server re-checks on booking.
  const seatsLeft = (pkg, startDate) => {
    const taken = db.occupancy
      .filter((o) => o.packageId === pkg.id && o.startDate === startDate)
      .reduce((s, o) => s + o.travellers, 0);
    return pkg.capacity - taken;
  };

  // Quick check for instant feedback in the UI. The server runs the same rules before saving.
  const validateBooking = ({ pkg, startDate, travellers }) => {
    if (!pkg || pkg.status !== 'active') return 'This package is not available right now.';
    if (!startDate) return 'Choose a start date.';
    if (startDate <= today()) return 'Start date must be in the future.';
    if (!Number.isInteger(travellers) || travellers < 1) return 'At least 1 traveller is required.';
    const left = seatsLeft(pkg, startDate);
    if (travellers > left) return left <= 0 ? 'Sold out for that date. Pick another date.' : `Only ${left} seat(s) left on that date.`;
    return null;
  };

  // Mock payment ("sandbox"). outcome: 'success' | 'declined'. No card data is ever collected or stored.
  const createBooking = async ({ pkg, startDate, travellers, tripId, outcome, note }) => {
    const res = await act('/bookings', json('POST', { packageId: pkg.id, startDate, travellers, tripId: tripId || undefined, outcome, note }));
    return res.ok ? { ok: true, booking: res.data } : res;
  };
  const retryPayment = (id, outcome) => act(`/bookings/${id}/retry-payment`, json('POST', { outcome }));
  const setBookingStatus = (id, status) => act(`/bookings/${id}/status`, json('PATCH', { status }));

  const canCancel = (b) => ['pending', 'confirmed'].includes(b.status) && b.startDate > today();
  const canReview = (b) => b.status === 'completed' || (b.status === 'confirmed' && b.endDate < today());

  /* ---------------- Reviews & saved ---------------- */
  const addReview = ({ bookingId, rating, comment }) => act('/reviews', json('POST', { bookingId, rating, comment }));
  const deleteReview = (id) => act(`/reviews/${id}`, json('DELETE'));

  const isSaved = (destinationId) => !!user && db.saved.some((s) => s.userId === user.id && s.destinationId === destinationId);
  const toggleSaved = async (destinationId) => {
    const wasSaved = isSaved(destinationId);
    const res = await act(`/saved/${destinationId}`, json(wasSaved ? 'DELETE' : 'PUT'));
    return res.ok ? { ok: true, saved: !wasSaved } : res;
  };

  const avgRating = (packageId) => {
    const rs = db.reviews.filter((r) => r.packageId === packageId);
    return rs.length ? { avg: rs.reduce((s, r) => s + r.rating, 0) / rs.length, count: rs.length } : { avg: 0, count: 0 };
  };

  const value = {
    db, user, toast, notify, report,
    register, login, logout, updateProfile, changePassword,
    saveDestination, deleteDestination, savePackage, deletePackage, setUserBlocked, deleteUser,
    createTrip, updateTrip, deleteTrip, addItem, updateItem, deleteItem, moveItem,
    seatsLeft, validateBooking, createBooking, retryPayment, setBookingStatus, canCancel, canReview,
    addReview, deleteReview, toggleSaved, isSaved, avgRating,
  };

  if (status === 'loading') return <div className="wrap section"><p className="muted">Loading Wayfarer…</p></div>;
  if (status === 'error') {
    return (
      <div className="wrap section narrow">
        <h1>Can’t reach the server</h1>
        <p className="form-error" role="alert">{loadError}</p>
        <p className="muted">Make sure the backend is running (<code>npm run dev</code> inside the <code>server</code> folder) and MongoDB is up.</p>
        <button className="btn" onClick={() => { setStatus('loading'); refresh(); }}>Try again</button>
      </div>
    );
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
