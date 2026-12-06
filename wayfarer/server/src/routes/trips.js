import { Router } from 'express';
import Trip from '../models/Trip.js';
import Destination from '../models/Destination.js';
import Booking from '../models/Booking.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError, asyncHandler, notFound } from '../utils/http.js';
import { cleanTrip, cleanItem, tripDatesError, hasErrors } from '../utils/validate.js';
import { daysBetween } from '../utils/dates.js';

const router = Router();

// Trips are private to the traveller who created them.
router.use(requireAuth, requireRole('traveller'));

const mine = async (req) => {
  const trip = await Trip.findOne({ _id: req.params.id, userId: req.user._id });
  if (!trip) throw notFound('Trip');
  return trip;
};

const fail = (errors) => new HttpError(400, 'Please check the highlighted fields.', errors);

router.get('/', asyncHandler(async (req, res) => {
  res.json(await Trip.find({ userId: req.user._id }).sort({ startDate: 1 }));
}));

router.post('/', asyncHandler(async (req, res) => {
  const { errors, data } = cleanTrip(req.body);
  if (!hasErrors(errors)) Object.assign(errors, tripDatesError(data.startDate, data.endDate) || {});
  if (hasErrors(errors)) throw fail(errors);
  if (!(await Destination.exists({ _id: data.destinationId }))) throw fail({ destinationId: 'Choose a destination.' });
  res.status(201).json(await Trip.create({ ...data, userId: req.user._id, items: [] }));
}));

router.get('/:id', asyncHandler(async (req, res) => res.json(await mine(req))));

router.put('/:id', asyncHandler(async (req, res) => {
  const trip = await mine(req);
  const { errors, data } = cleanTrip(req.body, { partial: true });
  if (hasErrors(errors)) throw fail(errors);
  const start = data.startDate || trip.startDate;
  const end = data.endDate || trip.endDate;
  const dateErr = tripDatesError(start, end);
  if (dateErr) throw fail(dateErr);
  // Do not strand activities on days that no longer exist.
  const days = daysBetween(start, end);
  if (trip.items.some((i) => i.dayNumber > days)) {
    throw fail({ endDate: `Some activities are planned after day ${days}. Move or remove them first.` });
  }
  if (data.destinationId && !(await Destination.exists({ _id: data.destinationId }))) throw fail({ destinationId: 'Choose a destination.' });
  trip.set(data);
  await trip.save();
  res.json(trip);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const trip = await mine(req);
  await trip.deleteOne();
  await Booking.updateMany({ tripId: trip._id }, { tripId: null }); // bookings stay, just unlinked
  res.json({ ok: true });
}));

/* ---------- itinerary items ---------- */

const tripDays = (trip) => Math.max(1, daysBetween(trip.startDate, trip.endDate));

router.post('/:id/items', asyncHandler(async (req, res) => {
  const trip = await mine(req);
  const { errors, data } = cleanItem(req.body, tripDays(trip));
  if (hasErrors(errors)) throw fail(errors);
  trip.items.push(data);
  await trip.save();
  res.status(201).json(trip);
}));

router.put('/:id/items/:itemId', asyncHandler(async (req, res) => {
  const trip = await mine(req);
  const item = trip.items.id(req.params.itemId);
  if (!item) throw notFound('Activity');
  const { errors, data } = cleanItem(req.body, tripDays(trip), { partial: true });
  if (hasErrors(errors)) throw fail(errors);
  item.set(data);
  await trip.save();
  res.json(trip);
}));

router.delete('/:id/items/:itemId', asyncHandler(async (req, res) => {
  const trip = await mine(req);
  const item = trip.items.id(req.params.itemId);
  if (!item) throw notFound('Activity');
  trip.items.pull(item._id);
  await trip.save();
  res.json(trip);
}));

// PATCH /api/trips/:id/items/:itemId/move   { dir: -1 | 1 }  swaps with the neighbour on the same day
router.patch('/:id/items/:itemId/move', asyncHandler(async (req, res) => {
  const dir = Number(req.body.dir);
  if (dir !== -1 && dir !== 1) throw new HttpError(400, 'dir must be -1 (up) or 1 (down).');
  const trip = await mine(req);
  const items = trip.items.map((i) => i.toObject()); // plain copies that keep their _id
  const idx = items.findIndex((i) => String(i._id) === req.params.itemId);
  if (idx < 0) throw notFound('Activity');
  const day = items[idx].dayNumber;
  let j = idx + dir;
  while (j >= 0 && j < items.length && items[j].dayNumber !== day) j += dir;
  if (j >= 0 && j < items.length) {
    [items[idx], items[j]] = [items[j], items[idx]];
    trip.items = items;
    await trip.save();
  }
  res.json(trip);
}));

export default router;
