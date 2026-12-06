// Small formatting and date helpers shared by the pages.
// (All data now lives in MongoDB behind the API, see src/utils/api.js and src/context/AppContext.jsx.)

export const img = (seed, w = 900, h = 600) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

export const today = () => new Date().toISOString().slice(0, 10);

export const addDays = (dateStr, n) => {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

export const fmtDate = (s) =>
  s ? new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
