import { Router } from 'express';
import User from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { HttpError, asyncHandler } from '../utils/http.js';
import { cleanRegister, cleanProfile, passwordError, hasErrors } from '../utils/validate.js';

const router = Router();

// POST /api/auth/register   { name, email, password, confirm?, role?, phone? }
router.post('/register', asyncHandler(async (req, res) => {
  const { errors, data } = cleanRegister(req.body);
  if (!hasErrors(errors) && (await User.exists({ email: data.email }))) {
    errors.email = 'An account with this email already exists. Try logging in.';
  }
  if (hasErrors(errors)) throw new HttpError(400, 'Please check the highlighted fields.', errors);

  const user = await User.create({
    name: data.name, email: data.email, phone: data.phone, role: data.role,
    passwordHash: await User.hash(data.password),
  });
  res.status(201).json({ token: signToken(user), user });
}));

// POST /api/auth/login   { email, password }
router.post('/login', asyncHandler(async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const user = email && password ? await User.findOne({ email }).select('+passwordHash') : null;
  // Same message for "no such user" and "wrong password" so emails cannot be probed.
  if (!user || !(await user.checkPassword(password))) throw new HttpError(401, 'Email or password is incorrect.');
  if (user.blocked) throw new HttpError(403, 'This account has been blocked. Contact the admin.');
  res.json({ token: signToken(user), user });
}));

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

// PUT /api/auth/me   { name?, phone?, preferences? }   (email and role cannot be changed here)
router.put('/me', requireAuth, asyncHandler(async (req, res) => {
  const { errors, data } = cleanProfile(req.body);
  if (hasErrors(errors)) throw new HttpError(400, 'Please check the highlighted fields.', errors);
  if (data.preferences !== undefined && req.user.role !== 'traveller') delete data.preferences;
  Object.assign(req.user, data);
  await req.user.save();
  res.json({ user: req.user });
}));

// PUT /api/auth/password   { oldPassword, newPassword }
router.put('/password', requireAuth, asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (typeof oldPassword !== 'string' || !(await user.checkPassword(oldPassword))) {
    throw new HttpError(400, 'Current password is incorrect.');
  }
  const err = passwordError(newPassword);
  if (err) throw new HttpError(400, 'New password needs 6+ characters with letters and numbers.');
  user.passwordHash = await User.hash(newPassword);
  await user.save();
  res.json({ ok: true });
}));

export default router;
