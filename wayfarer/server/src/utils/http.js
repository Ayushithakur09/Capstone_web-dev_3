// Small helpers shared by every route.

export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors; // optional { field: message } map for form errors
  }
}

// Express 4 does not catch rejected promises on its own.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Copy only the allowed keys from an object (blocks mass assignment).
export const pick = (obj, keys) =>
  Object.fromEntries(keys.filter((k) => obj && obj[k] !== undefined).map((k) => [k, obj[k]]));

export const notFound = (what = 'Item') => new HttpError(404, `${what} not found.`);
