import { Router } from 'express';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import Trip from '../models/Trip.js';
import Saved from '../models/Saved.js';
import User from '../models/User.js';
import { optionalAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';
import { HOLDS_SEATS } from '../utils/rules.js';
import { todayStr } from '../utils/dates.js';
import { visibleFilter } from './packages.js';

const router = Router();

// GET /api/bootstrap
// One call that returns everything the logged-in viewer is allowed to see, shaped like the old
// localStorage database. The React app calls it on load and after every change.
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const me = req.user || null;

  const [destinations, packages, reviews, occupancyRows] = await Promise.all([
    Destination.find().sort({ name: 1 }),
    Package.find(visibleFilter(me)).sort({ createdAt: 1 }),
    Review.find().sort({ createdAt: -1 }),
    // Seats taken per package and date, so the package page can show "seats left" without exposing bookings.
    Booking.aggregate([
      { $match: { status: { $in: HOLDS_SEATS }, startDate: { $gte: todayStr() } } },
      { $group: { _id: { packageId: '$packageId', startDate: '$startDate' }, travellers: { $sum: '$travellers' } } },
    ]),
  ]);
  const occupancy = occupancyRows.map((r) => ({ packageId: String(r._id.packageId), startDate: r._id.startDate, travellers: r.travellers }));

  let bookings = [], trips = [], saved = [], users = [];
  if (me?.role === 'traveller') {
    [bookings, trips, saved] = await Promise.all([
      Booking.find({ userId: me._id }).sort({ createdAt: 1 }),
      Trip.find({ userId: me._id }).sort({ startDate: 1 }),
      Saved.find({ userId: me._id }),
    ]);
  } else if (me?.role === 'provider') {
    bookings = await Booking.find({ providerId: me._id }).sort({ createdAt: 1 });
  } else if (me?.role === 'admin') {
    bookings = await Booking.find().sort({ createdAt: 1 });
  }

  // A traveller keeps seeing packages they booked even if the provider later hides them.
  const have = new Set(packages.map((p) => String(p._id)));
  const missing = [...new Set(bookings.map((b) => String(b.packageId)))].filter((id) => !have.has(id));
  if (missing.length) packages.push(...(await Package.find({ _id: { $in: missing } })));

  // Which people can this viewer see?
  if (me?.role === 'admin') {
    users = await User.find().sort({ createdAt: 1 });
  } else {
    const byId = new Map();
    // Everyone sees package owners by name only (the package page says "by <provider>").
    const ownerIds = [...new Set(packages.map((p) => String(p.providerId)))];
    const owners = await User.find({ _id: { $in: ownerIds } }).select('name role');
    owners.forEach((u) => byId.set(String(u._id), { id: String(u._id), name: u.name, role: u.role }));
    // Providers also see contact details of the travellers who booked them.
    if (me?.role === 'provider') {
      const travellerIds = [...new Set(bookings.map((b) => String(b.userId)))];
      const travellers = await User.find({ _id: { $in: travellerIds } });
      travellers.forEach((t) => byId.set(String(t._id), t.toJSON()));
    }
    if (me) byId.set(String(me._id), me.toJSON()); // always include yourself, in full
    users = [...byId.values()];
  }

  res.json({ user: me, db: { users, destinations, packages, reviews, bookings, trips, saved, occupancy } });
}));

export default router;
