// Input validation. Pure functions (no database), so they are easy to test.
// Every cleaner returns { errors, data }: errors is a { field: message } map, empty when valid.
import { isDateStr, daysBetween } from './dates.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const str = (v) => (typeof v === 'string' ? v.trim() : '');
const isInt = (n) => Number.isInteger(n);
const strList = (v, max) => Array.isArray(v) && v.length <= max && v.every((x) => typeof x === 'string');
const cleanList = (v) => v.map((s) => s.trim()).filter(Boolean);

export function passwordError(pw) {
  if (typeof pw !== 'string' || pw.length < 6) return 'Password must be at least 6 characters.';
  if (!/\d/.test(pw) || !/[a-zA-Z]/.test(pw)) return 'Use both letters and numbers.';
  if (pw.length > 72) return 'Password is too long (72 characters at most).';
  return null;
}

export function cleanRegister(b = {}) {
  const errors = {};
  const name = str(b.name);
  const email = str(b.email).toLowerCase();
  const phone = str(b.phone);
  if (name.length < 2) errors.name = 'Enter your full name (at least 2 characters).';
  else if (name.length > 80) errors.name = 'Name is too long.';
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  const pwErr = passwordError(b.password);
  if (pwErr) errors.password = pwErr;
  if (b.confirm !== undefined && b.confirm !== b.password) errors.confirm = 'Passwords do not match.';
  if (phone && !/^\d{10}$/.test(phone)) errors.phone = 'Phone must be 10 digits.';
  // Admin accounts can never be self-registered.
  const role = b.role === 'provider' ? 'provider' : 'traveller';
  return { errors, data: { name, email, phone, role, password: b.password } };
}

export function cleanProfile(b = {}) {
  const errors = {};
  const data = {};
  if (b.name !== undefined) {
    const name = str(b.name);
    if (name.length < 2) errors.name = 'Enter your name.';
    else if (name.length > 80) errors.name = 'Name is too long.';
    else data.name = name;
  }
  if (b.phone !== undefined) {
    const phone = str(b.phone);
    if (phone && !/^\d{10}$/.test(phone)) errors.phone = 'Phone must be 10 digits.';
    else data.phone = phone;
  }
  if (b.preferences !== undefined) {
    if (typeof b.preferences !== 'string' || b.preferences.length > 500) errors.preferences = 'Preferences must be under 500 characters.';
    else data.preferences = b.preferences.trim();
  }
  return { errors, data };
}

export function cleanDestination(b = {}, { partial = false } = {}) {
  const errors = {};
  const data = {};
  const has = (k) => b[k] !== undefined;
  if (!partial || has('name')) {
    const v = str(b.name);
    if (!v) errors.name = 'Enter a name.';
    else if (v.length > 80) errors.name = 'Name is too long.';
    else data.name = v;
  }
  if (!partial || has('category')) {
    const v = str(b.category);
    if (!v) errors.category = 'Enter a category.';
    else if (v.length > 40) errors.category = 'Category is too long.';
    else data.category = v;
  }
  if (!partial || has('description')) {
    const v = str(b.description);
    if (!v) errors.description = 'Add a short description.';
    else if (v.length > 2000) errors.description = 'Description is too long.';
    else data.description = v;
  }
  if (has('bestSeason')) data.bestSeason = str(b.bestSeason).slice(0, 60);
  if (has('images')) {
    if (!strList(b.images, 10)) errors.images = 'Images must be a list of up to 10 URLs.';
    else data.images = cleanList(b.images);
  }
  if (!partial && (!data.images || !data.images.length)) data.images = ['https://picsum.photos/seed/destination/900/600'];
  return { errors, data };
}

export function cleanPackage(b = {}, { partial = false } = {}) {
  const errors = {};
  const data = {};
  const has = (k) => b[k] !== undefined;
  if (!partial || has('title')) {
    const v = str(b.title);
    if (!v) errors.title = 'Enter a title.';
    else if (v.length > 120) errors.title = 'Title is too long.';
    else data.title = v;
  }
  if (!partial || has('destinationId')) {
    if (!b.destinationId || typeof b.destinationId !== 'string') errors.destinationId = 'Choose a destination.';
    else data.destinationId = b.destinationId;
  }
  if (!partial || has('durationDays')) {
    const n = Number(b.durationDays);
    if (!isInt(n) || n < 1 || n > 60) errors.durationDays = 'Duration must be a whole number from 1 to 60.';
    else data.durationDays = n;
  }
  if (!partial || has('price')) {
    const n = Number(b.price);
    if (!Number.isFinite(n) || n <= 0 || n > 10000000) errors.price = 'Enter a price above 0.';
    else data.price = n;
  }
  if (!partial || has('capacity')) {
    const n = Number(b.capacity);
    if (!isInt(n) || n < 1 || n > 1000) errors.capacity = 'Capacity must be a whole number, at least 1.';
    else data.capacity = n;
  }
  if (has('status')) {
    if (!['active', 'inactive'].includes(b.status)) errors.status = 'Status must be active or inactive.';
    else data.status = b.status;
  }
  if (has('description')) {
    if (typeof b.description !== 'string' || b.description.length > 3000) errors.description = 'Description is too long.';
    else data.description = b.description.trim();
  }
  if (has('inclusions')) {
    if (!strList(b.inclusions, 30)) errors.inclusions = 'Inclusions must be a list of text lines.';
    else data.inclusions = cleanList(b.inclusions);
  }
  if (has('images')) {
    if (!strList(b.images, 10)) errors.images = 'Images must be a list of up to 10 URLs.';
    else data.images = cleanList(b.images);
  }
  if (!partial && (!data.images || !data.images.length)) data.images = ['https://picsum.photos/seed/package/900/600'];
  return { errors, data };
}

export function cleanTrip(b = {}, { partial = false } = {}) {
  const errors = {};
  const data = {};
  const has = (k) => b[k] !== undefined;
  if (!partial || has('title')) {
    const v = str(b.title);
    if (!v) errors.title = 'Give your trip a name.';
    else if (v.length > 120) errors.title = 'Trip name is too long.';
    else data.title = v;
  }
  if (!partial || has('destinationId')) {
    if (!b.destinationId || typeof b.destinationId !== 'string') errors.destinationId = 'Choose a destination.';
    else data.destinationId = b.destinationId;
  }
  if (!partial || has('startDate')) {
    if (!isDateStr(b.startDate)) errors.startDate = 'Choose a start date.';
    else data.startDate = b.startDate;
  }
  if (!partial || has('endDate')) {
    if (!isDateStr(b.endDate)) errors.endDate = 'Choose an end date.';
    else data.endDate = b.endDate;
  }
  if (!partial || has('travellers')) {
    const n = Number(b.travellers);
    if (!isInt(n) || n < 1 || n > 100) errors.travellers = 'At least 1 traveller.';
    else data.travellers = n;
  }
  return { errors, data };
}

// The end-date check needs both dates, so callers run it after merging with the stored trip.
export function tripDatesError(startDate, endDate) {
  if (endDate < startDate) return { endDate: 'End date must be on or after the start date.' };
  if (daysBetween(startDate, endDate) > 60) return { endDate: 'A trip can cover at most 60 days.' };
  return null;
}

export function cleanItem(b = {}, tripDays, { partial = false } = {}) {
  const errors = {};
  const data = {};
  const has = (k) => b[k] !== undefined;
  if (!partial || has('title')) {
    const v = str(b.title);
    if (!v) errors.title = 'What are you doing?';
    else if (v.length > 150) errors.title = 'Title is too long.';
    else data.title = v;
  }
  if (!partial || has('dayNumber')) {
    const n = Number(b.dayNumber);
    if (!isInt(n) || n < 1 || n > tripDays) errors.dayNumber = `Day must be between 1 and ${tripDays}.`;
    else data.dayNumber = n;
  }
  if (has('location')) data.location = str(b.location).slice(0, 150);
  if (has('time')) {
    const t = str(b.time);
    if (t && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) errors.time = 'Time must look like 09:30.';
    else data.time = t;
  }
  if (has('notes')) data.notes = str(b.notes).slice(0, 500);
  return { errors, data };
}

export function cleanReview(b = {}) {
  const errors = {};
  const rating = Number(b.rating);
  const comment = str(b.comment);
  if (!isInt(rating) || rating < 1 || rating > 5) errors.rating = 'Choose a rating from 1 to 5.';
  if (comment.length < 5) errors.comment = 'Write at least a short comment.';
  else if (comment.length > 1000) errors.comment = 'Comment is too long (1000 characters at most).';
  return { errors, data: { rating, comment } };
}

export const hasErrors = (errors) => Object.keys(errors).length > 0;
