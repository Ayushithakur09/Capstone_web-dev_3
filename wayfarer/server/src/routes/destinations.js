import { Router } from 'express';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Saved from '../models/Saved.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError, asyncHandler, notFound } from '../utils/http.js';
import { cleanDestination, hasErrors } from '../utils/validate.js';

const router = Router();

// Public: GET /api/destinations?category=Beach&q=goa
router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (typeof req.query.category === 'string' && req.query.category) filter.category = req.query.category;
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    filter.name = { $regex: req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }
  res.json(await Destination.find(filter).sort({ name: 1 }));
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const d = await Destination.findById(req.params.id);
  if (!d) throw notFound('Destination');
  res.json(d);
}));

// Admin only from here down.
router.use(requireAuth, requireRole('admin'));

router.post('/', asyncHandler(async (req, res) => {
  const { errors, data } = cleanDestination(req.body);
  if (hasErrors(errors)) throw new HttpError(400, 'Please check the highlighted fields.', errors);
  res.status(201).json(await Destination.create(data));
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const { errors, data } = cleanDestination(req.body, { partial: true });
  if (hasErrors(errors)) throw new HttpError(400, 'Please check the highlighted fields.', errors);
  const d = await Destination.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!d) throw notFound('Destination');
  res.json(d);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  if (await Package.exists({ destinationId: req.params.id })) {
    throw new HttpError(409, 'Remove or move this destination’s packages first.');
  }
  const d = await Destination.findByIdAndDelete(req.params.id);
  if (!d) throw notFound('Destination');
  await Saved.deleteMany({ destinationId: d._id });
  res.json({ ok: true });
}));

export default router;
