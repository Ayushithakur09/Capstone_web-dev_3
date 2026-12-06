import { Router } from 'express';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError, asyncHandler, notFound } from '../utils/http.js';
import { cleanReview, hasErrors } from '../utils/validate.js';
import { reviewBookingError } from '../utils/rules.js';
import { todayStr } from '../utils/dates.js';

const router = Router();

// Public: GET /api/reviews?packageId=<id>
router.get('/', asyncHandler(async (req, res) => {
  const filter = typeof req.query.packageId === 'string' && req.query.packageId ? { packageId: req.query.packageId } : {};
  res.json(await Review.find(filter).sort({ createdAt: -1 }));
}));

// POST /api/reviews   { bookingId, rating, comment }   (the traveller who took the trip)
router.post('/', requireAuth, requireRole('traveller'), asyncHandler(async (req, res) => {
  const booking = typeof req.body.bookingId === 'string' ? await Booking.findOne({ _id: req.body.bookingId, userId: req.user._id }) : null;
  if (!booking) throw new HttpError(404, 'Booking not found.');
  const problem = reviewBookingError(booking, todayStr());
  if (problem) throw new HttpError(409, problem);
  if (await Review.exists({ bookingId: booking._id })) throw new HttpError(409, 'You already reviewed this trip.');

  const { errors, data } = cleanReview(req.body);
  if (hasErrors(errors)) throw new HttpError(400, Object.values(errors)[0], errors);

  // packageId comes from the booking, so nobody can review a package they never took.
  const review = await Review.create({
    ...data, userId: req.user._id, userName: req.user.name, bookingId: booking._id, packageId: booking.packageId,
  });
  res.status(201).json(review);
}));

// Admin moderation; authors may also remove their own review.
router.delete('/:id', requireAuth, asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw notFound('Review');
  if (req.user.role !== 'admin' && String(review.userId) !== String(req.user._id)) {
    throw new HttpError(403, 'You do not have permission to do that.');
  }
  await review.deleteOne();
  res.json({ ok: true });
}));

export default router;
