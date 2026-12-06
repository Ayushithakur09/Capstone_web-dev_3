import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { fmtDate, money, today, addDays } from '../utils/db.js';
import { Stars } from '../components/Stars.jsx';
import Field from '../components/Field.jsx';
import NotFound from './NotFound.jsx';

export default function PackageDetail() {
  const { id } = useParams();
  const { db, user, seatsLeft, avgRating } = useApp();
  const nav = useNavigate();
  const [active, setActive] = useState(0);
  const [date, setDate] = useState('');
  const [travellers, setTravellers] = useState(1);
  const [tripId, setTripId] = useState('');

  const p = db.packages.find((x) => x.id === id);
  if (!p || (p.status !== 'active' && user?.role !== 'admin' && user?.id !== p.providerId)) return <NotFound />;

  const dest = db.destinations.find((d) => d.id === p.destinationId);
  const provider = db.users.find((u) => u.id === p.providerId);
  const reviews = db.reviews.filter((r) => r.packageId === p.id);
  const r = avgRating(p.id);
  const left = date ? seatsLeft(p, date) : null;
  const myTrips = user ? db.trips.filter((t) => t.userId === user.id) : [];
  const tomorrow = addDays(today(), 1);

  const book = () => {
    if (!user) return nav('/login', { state: { from: `/packages/${p.id}` } });
    const qs = new URLSearchParams({ date, travellers: String(travellers) });
    if (tripId) qs.set('trip', tripId);
    nav(`/checkout/${p.id}?${qs.toString()}`);
  };

  const dateErr = date && date < tomorrow ? 'Pick a future date.' : date && left <= 0 ? 'Sold out on this date.' : '';
  const canBook = date && !dateErr && travellers >= 1 && travellers <= left;

  return (
    <section className="wrap section">
      <Link to={dest ? `/destinations/${dest.id}` : '/packages'} className="back">Back</Link>
      <div className="two-col">
        <div>
          <div className="gallery">
            <div className="gallery-main" style={{ backgroundImage: `url(${p.images[active]})` }} />
            <div className="gallery-thumbs">
              {p.images.map((src, i) => <button key={src} className={i === active ? 'on' : ''} onClick={() => setActive(i)} style={{ backgroundImage: `url(${src})` }} aria-label={`Photo ${i + 1}`} />)}
            </div>
          </div>
          <h1>{p.title}</h1>
          <p className="muted">{dest?.name} · {p.durationDays} days · by {provider?.name}</p>
          <p>{r.count ? <><Stars value={r.avg} /> {r.avg.toFixed(1)} ({r.count} review{r.count > 1 ? 's' : ''})</> : <span className="muted">No reviews yet</span>}</p>
          <p className="lead">{p.description}</p>
          <h2>What’s included</h2>
          <ul className="ticks">{p.inclusions.map((i) => <li key={i}>{i}</li>)}</ul>

          <h2>Reviews</h2>
          {reviews.length ? reviews.map((rv) => (
            <article key={rv.id} className="review">
              <div className="row-between"><strong>{rv.userName}</strong><span className="muted small">{fmtDate(rv.createdAt)}</span></div>
              <Stars value={rv.rating} size={14} />
              <p>{rv.comment}</p>
            </article>
          )) : <p className="empty">Reviews appear here after travellers complete this trip.</p>}
        </div>

        <aside className="book-box">
          <p className="price big">{money(p.price)}<small> / person</small></p>
          {user && user.role !== 'traveller' ? (
            <p className="notice">Log in with a traveller account to book this package.</p>
          ) : (
            <>
              <Field label="Start date" error={dateErr} hint={date && !dateErr ? `${left} seat(s) left · ends ${fmtDate(addDays(date, p.durationDays - 1))}` : undefined}>
                <input type="date" min={tomorrow} value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label="Travellers">
                <input type="number" min="1" max={p.capacity} value={travellers} onChange={(e) => setTravellers(Math.max(1, parseInt(e.target.value, 10) || 1))} />
              </Field>
              {user && myTrips.length > 0 && (
                <Field label="Link to a trip (optional)">
                  <select value={tripId} onChange={(e) => setTripId(e.target.value)}>
                    <option value="">None</option>
                    {myTrips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                  </select>
                </Field>
              )}
              <div className="row-between total"><span>Total</span><strong>{money(p.price * travellers)}</strong></div>
              <button className="btn btn-block" disabled={!canBook} onClick={book}>{user ? 'Continue to checkout' : 'Log in to book'}</button>
              {!date && <p className="muted small">Choose a date to check availability.</p>}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
