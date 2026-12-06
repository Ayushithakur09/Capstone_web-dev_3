import { Router } from 'express';
import User from '../models/User.js';
import Package from '../models/Package.js';
import Booking from '../models/Booking.js';
import Trip from '../models/Trip.js';
import Saved from '../models/Saved.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError, asyncHandler, notFound } from '../utils/http.js';
import { HOLDS_SEATS } from '../utils/rules.js';

const router = Router();

// Admin only: user management.
router.use(requireAuth, requireRole('admin'));

router.get('/', asyncHandler(async (_req, res) => res.json(await User.find().sort({ createdAt: 1 }))));

// PATCH /api/users/:id/block   { blocked: true | false }
router.patch('/:id/block', asyncHandler(async (req, res) => {
  if (typeof req.body.blocked !== 'boolean') throw new HttpError(400, 'blocked must be true or false.');
  const user = await User.findById(req.params.id);
  if (!user) throw notFound('User');
  if (String(user._id) === String(req.user._id)) throw new HttpError(400, 'You cannot block your own account.');
  user.blocked = req.body.blocked;
  await user.save();
  res.json(user);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw notFound('User');
  if (String(user._id) === String(req.user._id)) throw new HttpError(400, 'You cannot delete your own account.');

  // Never delete someone out from under a live booking.
  const providerPkgIds = (await Package.find({ providerId: user._id }).select('_id')).map((p) => p._id);
  const live = await Booking.exists({
    status: { $in: HOLDS_SEATS },
    $or: [{ userId: user._id }, { providerId: user._id }, { packageId: { $in: providerPkgIds } }],
  });
  if (live) throw new HttpError(409, 'This user has active bookings. Block the account instead, or cancel those bookings first.');

  await Promise.all([
    Package.deleteMany({ providerId: user._id }),
    Trip.deleteMany({ userId: user._id }),
    Saved.deleteMany({ userId: user._id }),
  ]);
  await user.deleteOne();
  res.json({ ok: true });
}));

export default router;
