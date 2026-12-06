import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { fmtDate, money, addDays } from '../utils/db.js';
import Field from '../components/Field.jsx';
import NotFound from './NotFound.jsx';

export default function Checkout() {
  const { packageId } = useParams();
  const [params] = useSearchParams();
  const { db, validateBooking, createBooking, notify } = useApp();
  const nav = useNavigate();
  const [outcome, setOutcome] = useState('success');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const pkg = db.packages.find((p) => p.id === packageId);
  if (!pkg) return <NotFound />;
  const startDate = params.get('date') || '';
  const travellers = parseInt(params.get('travellers') || '1', 10);
  const tripId = params.get('trip') || '';
  const dest = db.destinations.find((d) => d.id === pkg.destinationId);
  const problem = validateBooking({ pkg, startDate, travellers });

  const pay = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    const res = await createBooking({ pkg, startDate, travellers, tripId, outcome, note });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    if (res.booking.paymentStatus === 'paid') notify('Test payment successful. Booking request sent.');
    else notify('Test payment declined. You can retry from your booking.', 'err');
    nav(`/bookings/${res.booking.id}`, { replace: true });
  };

  return (
    <section className="wrap section narrow">
      <Link to={`/packages/${pkg.id}`} className="back">Back to package</Link>
      <h1>Checkout</h1>
      <div className="panel">
        <h3>{pkg.title}</h3>
        <p className="muted">{dest?.name} · {pkg.durationDays} days</p>
        <dl className="kv">
          <dt>Dates</dt><dd>{startDate ? `${fmtDate(startDate)} to ${fmtDate(addDays(startDate, pkg.durationDays - 1))}` : '—'}</dd>
          <dt>Travellers</dt><dd>{travellers}</dd>
          <dt>Price per person</dt><dd>{money(pkg.price)}</dd>
          <dt>Total</dt><dd><strong>{money(pkg.price * travellers)}</strong></dd>
        </dl>
      </div>

      {problem ? (
        <p className="form-error">{problem} <Link to={`/packages/${pkg.id}`}>Change your selection</Link></p>
      ) : (
        <>
          <div className="panel">
            <h3>Test payment</h3>
            <p className="notice">This is a sandbox. No money moves and no card details are collected or stored.</p>
            <div className="radio-cards" role="radiogroup" aria-label="Test payment result">
              <button type="button" role="radio" aria-checked={outcome === 'success'} className={outcome === 'success' ? 'on' : ''} onClick={() => setOutcome('success')}>
                <strong>Test card · approved</strong><span>Payment succeeds</span>
              </button>
              <button type="button" role="radio" aria-checked={outcome === 'declined'} className={outcome === 'declined' ? 'on' : ''} onClick={() => setOutcome('declined')}>
                <strong>Test card · declined</strong><span>Payment fails, so you can try the retry flow</span>
              </button>
            </div>
            <Field label="Note for the provider (optional)">
              <textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Dietary needs, pickup location…" />
            </Field>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn-block" onClick={pay} disabled={busy}>{busy ? 'Processing…' : `Pay ${money(pkg.price * travellers)} (test)`}</button>
        </>
      )}
    </section>
  );
}
