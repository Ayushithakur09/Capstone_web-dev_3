import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanRegister, cleanPackage, cleanTrip, cleanItem, cleanReview, tripDatesError, passwordError } from '../src/utils/validate.js';
import { addDays, daysBetween, isDateStr } from '../src/utils/dates.js';

test('register: valid input is cleaned and lower-cased', () => {
  const { errors, data } = cleanRegister({ name: '  Asha Verma ', email: ' Asha@Example.COM ', password: 'abc123', confirm: 'abc123', phone: '9876543210', role: 'provider' });
  assert.deepEqual(errors, {});
  assert.equal(data.email, 'asha@example.com');
  assert.equal(data.name, 'Asha Verma');
  assert.equal(data.role, 'provider');
});

test('register: nobody can sign up as admin', () => {
  const { data } = cleanRegister({ name: 'Eve', email: 'e@e.com', password: 'abc123', role: 'admin' });
  assert.equal(data.role, 'traveller');
});

test('register: reports every bad field', () => {
  const { errors } = cleanRegister({ name: 'A', email: 'nope', password: 'abc', confirm: 'x', phone: '123' });
  assert.deepEqual(Object.keys(errors).sort(), ['confirm', 'email', 'name', 'password', 'phone']);
});

test('password needs letters and numbers', () => {
  assert.ok(passwordError('abcdef'));
  assert.ok(passwordError('123456'));
  assert.ok(passwordError('a1'));
  assert.equal(passwordError('abc123'), null);
});

test('package: full validation and partial update', () => {
  const ok = cleanPackage({ title: 'T', destinationId: 'abc', durationDays: '3', price: '1000', capacity: 5, inclusions: [' a ', ''], images: [] });
  assert.deepEqual(ok.errors, {});
  assert.equal(ok.data.durationDays, 3);
  assert.deepEqual(ok.data.inclusions, ['a']);
  assert.equal(ok.data.images.length, 1); // placeholder image added

  const bad = cleanPackage({ title: '', price: 0, capacity: 0, durationDays: 0 });
  assert.ok(bad.errors.title && bad.errors.price && bad.errors.capacity && bad.errors.durationDays && bad.errors.destinationId);

  const partial = cleanPackage({ status: 'inactive' }, { partial: true });
  assert.deepEqual(partial, { errors: {}, data: { status: 'inactive' } });
  assert.ok(cleanPackage({ status: 'weird' }, { partial: true }).errors.status);
});

test('trip: dates are checked', () => {
  const { errors, data } = cleanTrip({ title: 'Goa', destinationId: 'x', startDate: '2027-01-10', endDate: '2027-01-12', travellers: 2 });
  assert.deepEqual(errors, {});
  assert.equal(tripDatesError(data.startDate, data.endDate), null);
  assert.ok(tripDatesError('2027-01-12', '2027-01-10').endDate);
  assert.ok(cleanTrip({ title: 'x', destinationId: 'x', startDate: 'tomorrow', endDate: '2027-01-12', travellers: 1 }).errors.startDate);
});

test('itinerary item: day must be inside the trip', () => {
  assert.deepEqual(cleanItem({ title: 'Fort', dayNumber: 2 }, 3).errors, {});
  assert.ok(cleanItem({ title: 'Fort', dayNumber: 4 }, 3).errors.dayNumber);
  assert.ok(cleanItem({ title: '', dayNumber: 1 }, 3).errors.title);
  assert.ok(cleanItem({ title: 'Fort', dayNumber: 1, time: '9am' }, 3).errors.time);
});

test('review: rating 1-5 and a short comment', () => {
  assert.deepEqual(cleanReview({ rating: 5, comment: 'Loved it' }).errors, {});
  assert.ok(cleanReview({ rating: 6, comment: 'Loved it' }).errors.rating);
  assert.ok(cleanReview({ rating: 3, comment: 'ok' }).errors.comment);
});

test('date helpers', () => {
  assert.equal(addDays('2027-01-30', 3), '2027-02-02');
  assert.equal(daysBetween('2027-01-10', '2027-01-12'), 3);
  assert.ok(isDateStr('2027-01-10'));
  assert.ok(!isDateStr('10/01/2027'));
  assert.ok(!isDateStr('2027-13-45'));
});
