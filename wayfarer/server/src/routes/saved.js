import { Router } from 'express';
import Saved from '../models/Saved.js';
import Destination from '../models/Destination.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler, notFound } from '../utils/http.js';

const router = Router();
router.use(requireAuth, requireRole('traveller'));

// GET /api/saved
router.get('/', asyncHandler(async (req, res) => res.json(await Saved.find({ userId: req.user._id }))));

// PUT /api/saved/:destinationId     save (safe to repeat)
router.put('/:destinationId', asyncHandler(async (req, res) => {
  if (!(await Destination.exists({ _id: req.params.destinationId }))) throw notFound('Destination');
  try {
    await Saved.create({ userId: req.user._id, destinationId: req.params.destinationId });
  } catch (e) {
    if (e?.code !== 11000) throw e; // already saved: nothing to do
  }
  res.json({ saved: true });
}));

// DELETE /api/saved/:destinationId   un-save (safe to repeat)
router.delete('/:destinationId', asyncHandler(async (req, res) => {
  await Saved.deleteOne({ userId: req.user._id, destinationId: req.params.destinationId });
  res.json({ saved: false });
}));

export default router;
