import mongoose from 'mongoose';
import { HttpError } from '../utils/http.js';

export const notFoundHandler = (req, _res, next) => next(new HttpError(404, `No route for ${req.method} ${req.originalUrl}`));

// Every error ends up here and leaves as { message, errors? } with a sensible status code.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, ...(err.errors ? { errors: err.errors } : {}) });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(400).json({ message: 'Please check the highlighted fields.', errors });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(404).json({ message: 'Item not found.' }); // malformed id
  }
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    const message = field === 'email' ? 'An account with this email already exists. Try logging in.' : `That ${field} already exists.`;
    return res.status(409).json({ message, errors: { [field]: message } });
  }
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ message: 'Request body is not valid JSON.' });
  if (err?.type === 'entity.too.large') return res.status(413).json({ message: 'Request body is too large.' });

  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server. Please try again.' });
};
