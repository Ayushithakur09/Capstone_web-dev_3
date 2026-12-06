// Business rules for bookings and reviews. Pure functions (no database), so they are easy to test.

export const BOOKING_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];
export const HOLDS_SEATS = ['pending', 'confirmed']; // statuses that use up seats

// Checks a new booking request. Returns an error message, or null when it is fine.
export function bookingRequestError({ pkg, startDate, travellers, today, seatsLeft }) {
  if (!pkg || pkg.status !== 'active') return 'This package is not available right now.';
  if (!startDate) return 'Choose a start date.';
  if (startDate <= today) return 'Start date must be in the future.';
  if (!Number.isInteger(travellers) || travellers < 1) return 'At least 1 traveller is required.';
  if (travellers > seatsLeft) return seatsLeft <= 0 ? 'Sold out for that date. Pick another date.' : `Only ${seatsLeft} seat(s) left on that date.`;
  return null;
}

// Who may move a booking to which status. Returns an error message, or null when allowed.
//   traveller (owner)   : cancel their own booking before it starts
//   provider (of pkg)   : pending -> confirmed | rejected, confirmed -> completed
//   admin               : any status (but never "confirmed" without payment)
export function bookingStatusError({ role, isOwner, isProvider, booking, next, today }) {
  if (!BOOKING_STATUSES.includes(next)) return 'Unknown booking status.';
  if (booking.status === next) return `Booking is already ${next}.`;

  if (role === 'admin') {
    if (next === 'confirmed' && booking.paymentStatus !== 'paid') return 'Payment has not been received for this booking.';
    return null;
  }
  if (role === 'provider' && isProvider) {
    if (booking.status === 'pending' && next === 'confirmed') {
      return booking.paymentStatus === 'paid' ? null : 'Payment has not been received for this booking.';
    }
    if (booking.status === 'pending' && next === 'rejected') return null;
    if (booking.status === 'confirmed' && next === 'completed') return null;
    return `A ${booking.status} booking cannot be changed to ${next}.`;
  }
  if (role === 'traveller' && isOwner) {
    if (next !== 'cancelled') return 'Travellers can only cancel their own bookings.';
    if (!HOLDS_SEATS.includes(booking.status)) return 'This booking can no longer be cancelled.';
    if (booking.startDate <= today) return 'This trip has already started, so it cannot be cancelled.';
    return null;
  }
  return 'You do not have permission to change this booking.';
}

// A paid booking that ends up cancelled or rejected is refunded (sandbox payment only).
export const refundApplies = (next, paymentStatus) => ['cancelled', 'rejected'].includes(next) && paymentStatus === 'paid';

// Reviews are allowed once the trip is over.
export function reviewBookingError(booking, today) {
  const finished = booking.status === 'completed' || (booking.status === 'confirmed' && booking.endDate < today);
  return finished ? null : 'You can review a trip after it has finished.';
}
