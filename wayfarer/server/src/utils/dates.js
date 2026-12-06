// Dates travel as plain "YYYY-MM-DD" strings, same as the frontend, so string comparison works.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isDateStr = (s) => typeof s === 'string' && DATE_RE.test(s) && !Number.isNaN(Date.parse(s));

export const todayStr = () => new Date().toISOString().slice(0, 10);

export const addDays = (dateStr, n) => {
  const d = new Date(dateStr);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Number of days a trip covers, counting both end dates.
export const daysBetween = (start, end) => Math.round((new Date(end) - new Date(start)) / 86400000) + 1;
