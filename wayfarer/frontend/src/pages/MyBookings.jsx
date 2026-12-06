import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { fmtDate, money } from '../utils/db.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function MyBookings() {
  const { db, user, setBookingStatus, canCancel, canReview, report } = useApp();
  const list = db.bookings.filter((b) => b.userId === user.id).sort((a, b) => b.startDate.localeCompare(a.startDate));

  return (
    <section className="wrap section">
      <h1>My bookings</h1>
      {list.length ? (
        <div className="list">
          {list.map((b) => {
            const pk = db.packages.find((p) => p.id === b.packageId);
            const reviewed = db.reviews.some((r) => r.bookingId === b.id);
            return (
              <article className="list-row" key={b.id}>
                <div>
                  <h3><Link to={`/bookings/${b.id}`}>{pk?.title}</Link></h3>
                  <p className="muted">{b.bookingRef} · {fmtDate(b.startDate)} to {fmtDate(b.endDate)} · {b.travellers} traveller(s) · {money(b.total)}</p>
                  <p><StatusBadge status={b.status} /> <StatusBadge status={b.paymentStatus} /></p>
                </div>
                <div className="actions">
                  <Link className="btn btn-ghost btn-sm" to={`/bookings/${b.id}`}>Details</Link>
                  {canReview(b) && !reviewed && <Link className="btn btn-sm" to={`/bookings/${b.id}`}>Write review</Link>}
                  {canCancel(b) && <button className="btn btn-danger btn-sm" onClick={async () => window.confirm('Cancel this booking?') && report(await setBookingStatus(b.id, 'cancelled'), 'Booking cancelled.')}>Cancel</button>}
                </div>
              </article>
            );
          })}
        </div>
      ) : <p className="empty">No bookings yet. <Link to="/packages">Find a package</Link> and book your first trip.</p>}
    </section>
  );
}
