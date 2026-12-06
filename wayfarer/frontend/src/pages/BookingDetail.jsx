import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { fmtDate, money } from '../utils/db.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { StarInput } from '../components/Stars.jsx';
import NotFound from './NotFound.jsx';

export default function BookingDetail() {
  const { id } = useParams();
  const { db, user, setBookingStatus, retryPayment, canCancel, canReview, addReview, notify, report } = useApp();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [rErr, setRErr] = useState('');

  const b = db.bookings.find((x) => x.id === id);
  const allowed = b && (user.role === 'admin' || b.userId === user.id || b.providerId === user.id);
  if (!allowed) return <NotFound />;

  const pkg = db.packages.find((p) => p.id === b.packageId);
  const dest = db.destinations.find((d) => d.id === pkg?.destinationId);
  const trav = db.users.find((u) => u.id === b.userId);
  const trip = db.trips.find((t) => t.id === b.tripId);
  const review = db.reviews.find((r) => r.bookingId === b.id);
  const isOwner = b.userId === user.id;

  const submitReview = async (e) => {
    e.preventDefault();
    const res = await addReview({ bookingId: b.id, rating, comment });
    if (!res.ok) return setRErr(res.error);
    notify('Thanks for your review.');
  };

  return (
    <section className="wrap section narrow">
      <Link to={isOwner ? '/bookings' : `/${user.role}`} className="back">Back</Link>
      <div className="ticket">
        <div className="ticket-head">
          <div><span className="muted small">Booking reference</span><h1>{b.bookingRef}</h1></div>
          <StatusBadge status={b.status} />
        </div>
        <dl className="kv">
          <dt>Package</dt><dd><Link to={`/packages/${b.packageId}`}>{pkg?.title || 'Removed package'}</Link></dd>
          <dt>Destination</dt><dd>{dest?.name}</dd>
          <dt>Dates</dt><dd>{fmtDate(b.startDate)} to {fmtDate(b.endDate)}</dd>
          <dt>Travellers</dt><dd>{b.travellers}</dd>
          <dt>Total</dt><dd><strong>{money(b.total)}</strong></dd>
          <dt>Test payment</dt><dd><StatusBadge status={b.paymentStatus} /></dd>
          {!isOwner && <><dt>Traveller</dt><dd>{trav?.name} · {trav?.email}{trav?.phone ? ` · ${trav.phone}` : ''}</dd></>}
          {trip && <><dt>Trip</dt><dd>{isOwner ? <Link to={`/trips/${trip.id}`}>{trip.title}</Link> : trip.title}</dd></>}
          {b.note && <><dt>Note</dt><dd>{b.note}</dd></>}
        </dl>

        <div className="ticket-foot">
          {b.status === 'pending' && b.paymentStatus === 'failed' && isOwner && (
            <div className="notice">
              Payment was declined, so the provider will not confirm yet.
              <div className="actions">
                <button className="btn btn-sm" onClick={async () => report(await retryPayment(b.id, 'success'), 'Test payment successful.')}>Retry with approved test card</button>
              </div>
            </div>
          )}
          {isOwner && canCancel(b) && (
            <button className="btn btn-danger" onClick={async () => window.confirm('Cancel this booking?') && report(await setBookingStatus(b.id, 'cancelled'), 'Booking cancelled.')}>Cancel booking</button>
          )}
          {!isOwner && user.role !== 'traveller' && (
            <div className="actions">
              {b.status === 'pending' && <>
                <button className="btn btn-sm" disabled={b.paymentStatus !== 'paid'} onClick={async () => report(await setBookingStatus(b.id, 'confirmed'), 'Booking confirmed.')}>Confirm</button>
                <button className="btn btn-danger btn-sm" onClick={async () => report(await setBookingStatus(b.id, 'rejected'), 'Booking rejected.')}>Reject</button>
              </>}
              {b.status === 'confirmed' && <button className="btn btn-sm" onClick={async () => report(await setBookingStatus(b.id, 'completed'), 'Marked as completed.')}>Mark completed</button>}
              {b.status === 'pending' && b.paymentStatus !== 'paid' && <span className="muted small">Waiting for payment</span>}
            </div>
          )}
        </div>
      </div>

      {isOwner && canReview(b) && !review && (
        <form className="panel" onSubmit={submitReview}>
          <h3>Review this trip</h3>
          <StarInput value={rating} onChange={setRating} />
          <textarea rows="3" placeholder="What stood out?" value={comment} onChange={(e) => setComment(e.target.value)} />
          {rErr && <p className="form-error" role="alert">{rErr}</p>}
          <button className="btn">Submit review</button>
        </form>
      )}
      {review && <div className="panel"><h3>Your review</h3><p>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</p><p>{review.comment}</p></div>}
    </section>
  );
}
