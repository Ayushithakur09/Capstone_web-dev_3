import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { fmtDate, today } from '../utils/db.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function TravellerDashboard() {
  const { db, user } = useApp();
  const trips = db.trips.filter((t) => t.userId === user.id);
  const bookings = db.bookings.filter((b) => b.userId === user.id);
  const upcoming = bookings.filter((b) => ['pending', 'confirmed'].includes(b.status) && b.startDate >= today()).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const saved = db.saved.filter((s) => s.userId === user.id).length;

  return (
    <section className="wrap section">
      <h1>Hello, {user.name.split(' ')[0]}</h1>
      <div className="stats">
        <Link to="/trips" className="stat"><strong>{trips.length}</strong><span>Trips planned</span></Link>
        <Link to="/bookings" className="stat"><strong>{bookings.length}</strong><span>Bookings</span></Link>
        <Link to="/bookings" className="stat"><strong>{upcoming.length}</strong><span>Upcoming</span></Link>
        <Link to="/saved" className="stat"><strong>{saved}</strong><span>Saved places</span></Link>
      </div>

      <div className="row-between"><h2>Upcoming bookings</h2><Link to="/bookings">All bookings</Link></div>
      {upcoming.length ? (
        <div className="list">
          {upcoming.map((b) => {
            const pk = db.packages.find((p) => p.id === b.packageId);
            return (
              <article className="list-row" key={b.id}>
                <div><h3><Link to={`/bookings/${b.id}`}>{pk?.title}</Link></h3><p className="muted">{fmtDate(b.startDate)} · {b.bookingRef}</p></div>
                <StatusBadge status={b.status} />
              </article>
            );
          })}
        </div>
      ) : <p className="empty">Nothing coming up. <Link to="/packages">Browse packages</Link></p>}

      <div className="row-between"><h2>Your trips</h2><Link to="/trips">Open planner</Link></div>
      {trips.length ? (
        <div className="list">
          {trips.slice(0, 3).map((t) => (
            <article className="list-row" key={t.id}>
              <div><h3><Link to={`/trips/${t.id}`}>{t.title}</Link></h3><p className="muted">{fmtDate(t.startDate)} to {fmtDate(t.endDate)} · {t.items.length} activities</p></div>
            </article>
          ))}
        </div>
      ) : <p className="empty">No trips yet. <Link to="/trips">Plan your first trip</Link></p>}
    </section>
  );
}
