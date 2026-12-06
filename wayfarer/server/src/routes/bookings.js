import { Router } from 'express';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import Booking from '../models/Booking.js';
import Package from '../models/Package.js';
import Trip from '../models/Trip.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError, asyncHandler, notFound } from '../utils/http.js';
import { addDays, isDateStr, todayStr } from '../utils/dates.js';
import { HOLDS_SEATS, bookingRequestError, bookingStatusError, refundApplies } from '../utils/rules.js';

const router = Router();
router.use(requireAuth);

// Seats already taken for one package on one departure date.
export async function seatsTaken(packageId, startDate) {
  const rows = await Booking.aggregate([
    { $match: { packageId: new mongoose.Types.ObjectId(String(packageId)), startDate, status: { $in: HOLDS_SEATS } } },
    { $group: { _id: null, n: { $sum: '$travellers' } } },
  ]);
  return rows[0]?.n || 0;
}

const newRef = () => 'WF-' + crypto.randomBytes(4).toString('hex').slice(0, 6).toUpperCase();

// Who can open a booking: the traveller, that package's provider, or an admin.
const canView = (user, b) =>
  user.role === 'admin' || String(b.userId) === String(user._id) || String(b.providerId) === String(user._id);

// GET /api/bookings?status=pending
router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'traveller') filter.userId = req.user._id;
  else if (req.user.role === 'provider') filter.providerId = req.user._id;
  if (typeof req.query.status === 'string' && req.query.status) filter.status = req.query.status;
  res.json(await Booking.find(filter).sort({ createdAt: -1 }));
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const b = await Booking.findById(req.params.id);
  if (!b || !canView(req.user, b)) throw notFound('Booking');
  res.json(b);
}));

// POST /api/bookings   { packageId, startDate, travellers, tripId?, outcome: 'success'|'declined', note? }
// The price, total, end date and provider are all worked out here, never trusted from the client.
// Payment is a sandbox: `outcome` stands in for the result a real gateway would return. No card data exists.
router.post('/', requireRole('traveller'), asyncHandler(async (req, res) => {
  const { packageId, startDate, tripId, note } = req.body;
  const travellers = Number(req.body.travellers);
  const pkg = typeof packageId === 'string' ? await Package.findById(packageId) : null;
  if (!isDateStr(startDate)) throw new HttpError(400, 'Choose a start date.');

  const taken = pkg ? await seatsTaken(pkg._id, startDate) : 0;
  const problem = bookingRequestError({ pkg, startDate, travellers, today: todayStr(), seatsLeft: pkg ? pkg.capacity - taken : 0 });
  if (problem) throw new HttpError(409, problem);

  if (tripId) {
    const trip = await Trip.findOne({ _id: tripId, userId: req.user._id });
    if (!trip) throw new HttpError(400, 'That trip was not found.');
  }

  const doc = {
    userId: req.user._id, packageId: pkg._id, providerId: pkg.providerId, tripId: tripId || null,
    startDate, endDate: addDays(startDate, pkg.durationDays - 1), travellers,
    total: pkg.price * travellers, status: 'pending',
    paymentStatus: req.body.outcome === 'success' ? 'paid' : 'failed',
    note: typeof note === 'string' ? note.trim().slice(0, 500) : '',
  };

  let booking;
  for (let attempt = 0; attempt < 5 && !booking; attempt++) {
    try {
      booking = await Booking.create({ ...doc, bookingRef: newRef() });
    } catch (e) {
      if (!(e?.code === 11000 && e.keyPattern?.bookingRef)) throw e; // only retry a reference clash
    }
  }
  if (!booking) throw new HttpError(500, 'Could not create a booking reference. Please try again.');

  // Two people booking the last seats at the same moment could both pass the check above.
  // Count again now that ours exists; if we pushed past capacity, back out.
  if ((await seatsTaken(pkg._id, startDate)) > pkg.capacity) {
    await booking.deleteOne();
    throw new HttpError(409, 'Sorry, those seats were just taken. Please pick another date.');
  }
  res.status(201).json(booking);
}));

// PATCH /api/bookings/:id/status   { status }
router.patch('/:id/status', asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking || !canView(req.user, booking)) throw notFound('Booking');

  const problem = bookingStatusError({
    role: req.user.role,
    isOwner: String(booking.userId) === String(req.user._id),
    isProvider: String(booking.providerId) === String(req.user._id),
    booking, next: req.body.status, today: todayStr(),
  });
  if (problem) throw new HttpError(problem.startsWith('You do not') ? 403 : 409, problem);

  if (refundApplies(req.body.status, booking.paymentStatus)) booking.paymentStatus = 'refunded';
  booking.status = req.body.status;
  await booking.save();
  res.json(booking);
}));

// POST /api/bookings/:id/retry-payment   { outcome: 'success' | 'declined' }   (traveller who owns it)
router.post('/:id/retry-payment', requireRole('traveller'), asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id });
  if (!booking) throw notFound('Booking');
  if (booking.status !== 'pending' || booking.paymentStatus !== 'failed') {
    throw new HttpError(409, 'There is no failed payment to retry on this booking.');
  }
  booking.paymentStatus = req.body.outcome === 'success' ? 'paid' : 'failed';
  await booking.save();
  res.json(booking);
}));

export default router;
