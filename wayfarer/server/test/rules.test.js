import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookingRequestError, bookingStatusError, refundApplies, reviewBookingError } from '../src/utils/rules.js';

const today = '2027-01-01';
const pkg = { status: 'active' };

test('booking request: seats, dates and traveller count', () => {
  const base = { pkg, startDate: '2027-02-01', travellers: 2, today, seatsLeft: 5 };
  assert.equal(bookingRequestError(base), null);
  assert.match(bookingRequestError({ ...base, pkg: { status: 'inactive' } }), /not available/);
  assert.match(bookingRequestError({ ...base, startDate: today }), /future/);
  assert.match(bookingRequestError({ ...base, travellers: 0 }), /At least 1/);
  assert.match(bookingRequestError({ ...base, travellers: 1.5 }), /At least 1/);
  assert.match(bookingRequestError({ ...base, travellers: 6 }), /Only 5 seat/);
  assert.match(bookingRequestError({ ...base, seatsLeft: 0 }), /Sold out/);
});

const booking = (o = {}) => ({ status: 'pending', paymentStatus: 'paid', startDate: '2027-02-01', endDate: '2027-02-03', ...o });

test('traveller can cancel only their own, future, active booking', () => {
  const t = { role: 'traveller', isOwner: true, isProvider: false, today };
  assert.equal(bookingStatusError({ ...t, booking: booking(), next: 'cancelled' }), null);
  assert.equal(bookingStatusError({ ...t, booking: booking({ status: 'confirmed' }), next: 'cancelled' }), null);
  assert.match(bookingStatusError({ ...t, booking: booking(), next: 'confirmed' }), /only cancel/);
  assert.match(bookingStatusError({ ...t, booking: booking({ startDate: '2026-12-31' }), next: 'cancelled' }), /already started/);
  assert.match(bookingStatusError({ ...t, booking: booking({ status: 'completed' }), next: 'cancelled' }), /no longer/);
  assert.match(bookingStatusError({ ...t, isOwner: false, booking: booking(), next: 'cancelled' }), /permission/);
});

test('provider follows pending -> confirmed/rejected -> completed', () => {
  const p = { role: 'provider', isOwner: false, isProvider: true, today };
  assert.equal(bookingStatusError({ ...p, booking: booking(), next: 'confirmed' }), null);
  assert.equal(bookingStatusError({ ...p, booking: booking(), next: 'rejected' }), null);
  assert.equal(bookingStatusError({ ...p, booking: booking({ status: 'confirmed' }), next: 'completed' }), null);
  assert.match(bookingStatusError({ ...p, booking: booking({ paymentStatus: 'failed' }), next: 'confirmed' }), /Payment/);
  assert.match(bookingStatusError({ ...p, booking: booking({ status: 'rejected' }), next: 'confirmed' }), /cannot be changed/);
  assert.match(bookingStatusError({ ...p, isProvider: false, booking: booking(), next: 'confirmed' }), /permission/);
});

test('admin can set any status, but not confirm an unpaid booking', () => {
  const a = { role: 'admin', isOwner: false, isProvider: false, today };
  assert.equal(bookingStatusError({ ...a, booking: booking(), next: 'completed' }), null);
  assert.match(bookingStatusError({ ...a, booking: booking({ paymentStatus: 'failed' }), next: 'confirmed' }), /Payment/);
  assert.match(bookingStatusError({ ...a, booking: booking(), next: 'bogus' }), /Unknown/);
});

test('refunds only for paid bookings that end cancelled or rejected', () => {
  assert.ok(refundApplies('cancelled', 'paid'));
  assert.ok(refundApplies('rejected', 'paid'));
  assert.ok(!refundApplies('cancelled', 'failed'));
  assert.ok(!refundApplies('completed', 'paid'));
});

test('reviews open up after the trip', () => {
  assert.equal(reviewBookingError({ status: 'completed', endDate: '2027-03-01' }, today), null);
  assert.equal(reviewBookingError({ status: 'confirmed', endDate: '2026-12-30' }, today), null);
  assert.ok(reviewBookingError({ status: 'confirmed', endDate: '2027-03-01' }, today));
  assert.ok(reviewBookingError({ status: 'pending', endDate: '2026-12-30' }, today));
});
