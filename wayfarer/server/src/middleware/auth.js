import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import User from '../models/User.js';
import { HttpError, asyncHandler } from '../utils/http.js';

export const signToken = (user) => jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

const tokenFrom = (req) => {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7).trim() : null;
};

// The user is re-read from the database on every request, so blocking or deleting an account
// takes effect immediately and the role always comes from the database, never from the token.
async function loadUser(token) {
  const { sub } = jwt.verify(token, config.jwtSecret);
  return User.findById(sub);
}

// Protected routes: a valid token is required.
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = tokenFrom(req);
  if (!token) throw new HttpError(401, 'Please log in to continue.');
  let user;
  try {
    user = await loadUser(token);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }
  if (!user) throw new HttpError(401, 'Your account no longer exists.');
  if (user.blocked) throw new HttpError(403, 'This account has been blocked. Contact the admin.');
  req.user = user;
  next();
});

// Public routes that return more to logged-in users (e.g. a provider also sees their own inactive packages).
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = tokenFrom(req);
  if (token) {
    try {
      const user = await loadUser(token);
      if (user && !user.blocked) req.user = user;
    } catch {
      /* an invalid token on a public route simply means "not logged in" */
    }
  }
  next();
});

// Role-based authorization, enforced on the server whatever the frontend hides.
export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'You do not have permission to do that.'));
