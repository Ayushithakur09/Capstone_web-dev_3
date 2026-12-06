import { Router } from 'express';
import Package from '../models/Package.js';
import Destination from '../models/Destination.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import User from '../models/User.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError, asyncHandler, notFound } from '../utils/http.js';
import { cleanPackage, hasErrors } from '../utils/validate.js';
import { HOLDS_SEATS } from '../utils/rules.js';

const router = Router();

// Which packages may this viewer see? Everyone: active ones. Providers: also their own. Admin: all.
export const visibleFilter = (user) => {
  if (user?.role === 'admin') return {};
  if (user?.role === 'provider') return { $or: [{ status: 'active' }, { providerId: user._id }] };
  return { status: 'active' };
};

// GET /api/packages?destination=<id>&q=text&maxPrice=20000&maxDays=5
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const filter = visibleFilter(req.user);
  const { destination, q, maxPrice, maxDays } = req.query;
  const and = [filter];
  if (typeof destination === 'string' && destination) and.push({ destinationId: destination });
  if (typeof q === 'string' && q.trim()) and.push({ title: { $regex: q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } });
  if (Number(maxPrice) > 0) and.push({ price: { $lte: Number(maxPrice) } });
  if (Number(maxDays) > 0) and.push({ durationDays: { $lte: Number(maxDays) } });
  res.json(await Package.find({ $and: and }).sort({ createdAt: -1 }));
}));

router.get('/:id', optionalAuth, asyncHandler(async (req, res) => {
  const p = await Package.findOne({ $and: [{ _id: req.params.id }, visibleFilter(req.user)] });
  if (!p) throw notFound('Package');
  res.json(p);
}));

// Providers and admins manage packages.
router.use(requireAuth, requireRole('provider', 'admin'));

// A provider may only touch their own packages; an admin may touch any.
async function loadManaged(req) {
  const p = await Package.findById(req.params.id);
  if (!p) throw notFound('Package');
  if (req.user.role !== 'admin' && String(p.providerId) !== String(req.user._id)) {
    throw new HttpError(403, 'You can only change your own packages.');
  }
  return p;
}

const assertDestination = async (id) => {
  if (!(await Destination.exists({ _id: id }))) throw new HttpError(400, 'That destination does not exist.', { destinationId: 'Choose a destination.' });
};

router.post('/', asyncHandler(async (req, res) => {
  const { errors, data } = cleanPackage(req.body);
  if (hasErrors(errors)) throw new HttpError(400, 'Please check the highlighted fields.', errors);
  await assertDestination(data.destinationId);

  data.providerId = req.user._id;
  if (req.user.role === 'admin' && req.body.providerId) {
    const owner = await User.findById(req.body.providerId);
    if (!owner || owner.role === 'traveller') throw new HttpError(400, 'Packages must belong to a provider.');
    data.providerId = owner._id;
  }
  res.status(201).json(await Package.create(data));
}));

// Partial updates are fine, e.g. { status: 'inactive' } to hide a package.
router.put('/:id', asyncHandler(async (req, res) => {
  const p = await loadManaged(req);
  const { errors, data } = cleanPackage(req.body, { partial: true });
  if (hasErrors(errors)) throw new HttpError(400, 'Please check the highlighted fields.', errors);
  if (data.destinationId) await assertDestination(data.destinationId);
  p.set(data);
  await p.save();
  res.json(p);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const p = await loadManaged(req);
  if (await Booking.exists({ packageId: p._id, status: { $in: HOLDS_SEATS } })) {
    throw new HttpError(409, 'This package has active bookings. Set it to inactive instead.');
  }
  await p.deleteOne();
  await Review.deleteMany({ packageId: p._id });
  res.json({ ok: true });
}));

export default router;
