import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { fmtDate, money } from '../utils/db.js';
import PackageForm from '../components/PackageForm.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function ProviderDashboard() {
  const { db, user, savePackage, deletePackage, setBookingStatus, report } = useApp();
  const [editing, setEditing] = useState(null); // null | 'new' | package
  const mine = db.packages.filter((p) => p.providerId === user.id);
  const bookings = db.bookings.filter((b) => b.providerId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pending = bookings.filter((b) => b.status === 'pending');
  const revenue = bookings.filter((b) => ['confirmed', 'completed'].includes(b.status) && b.paymentStatus === 'paid').reduce((s, b) => s + b.total, 0);

  const save = async (pkg) => {
    const res = await savePackage({ ...pkg, providerId: user.id });
    if (!report(res, pkg.id ? 'Package updated.' : 'Package added.')) return;
    setEditing(null);
  };

  const del = async (p) => {
    if (!window.confirm(`Delete “${p.title}”?`)) return;
    report(await deletePackage(p.id), 'Package deleted.');
  };

  return (
    <section className="wrap section">
      <h1>Provider dashboard</h1>
      <div className="stats">
        <div className="stat"><strong>{mine.length}</strong><span>Packages</span></div>
        <div className="stat"><strong>{bookings.length}</strong><span>Booking requests</span></div>
        <div className="stat"><strong>{pending.length}</strong><span>Waiting for you</span></div>
        <div className="stat"><strong>{money(revenue)}</strong><span>Confirmed revenue</span></div>
      </div>

      <div className="row-between"><h2>My packages</h2>{!editing && <button className="btn" onClick={() => setEditing('new')}>Add package</button>}</div>
      {editing && <PackageForm initial={editing === 'new' ? null : editing} destinations={db.destinations} onSave={save} onCancel={() => setEditing(null)} />}
      {mine.length ? (
        <div className="list">
          {mine.map((p) => {
            const d = db.destinations.find((x) => x.id === p.destinationId);
            return (
              <article className="list-row" key={p.id}>
                <div><h3><Link to={`/packages/${p.id}`}>{p.title}</Link></h3><p className="muted">{d?.name} · {p.durationDays} days · {money(p.price)} · {p.capacity} seats</p></div>
                <div className="actions">
                  <StatusBadge status={p.status} />
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(p)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => del(p)}>Delete</button>
                </div>
              </article>
            );
          })}
        </div>
      ) : !editing && <p className="empty">You have not listed any packages. Add one so travellers can book it.</p>}

      <h2>Booking requests</h2>
      {bookings.length ? (
        <div className="list">
          {bookings.map((b) => {
            const pk = db.packages.find((p) => p.id === b.packageId);
            const t = db.users.find((u) => u.id === b.userId);
            return (
              <article className="list-row" key={b.id}>
                <div>
                  <h3><Link to={`/bookings/${b.id}`}>{pk?.title}</Link></h3>
                  <p className="muted">{b.bookingRef} · {t?.name} · {fmtDate(b.startDate)} · {b.travellers} traveller(s) · {money(b.total)}</p>
                  <p><StatusBadge status={b.status} /> <StatusBadge status={b.paymentStatus} /></p>
                </div>
                <div className="actions">
                  {b.status === 'pending' && <>
                    <button className="btn btn-sm" disabled={b.paymentStatus !== 'paid'} title={b.paymentStatus !== 'paid' ? 'Payment not received' : ''} onClick={async () => report(await setBookingStatus(b.id, 'confirmed'), 'Booking confirmed.')}>Confirm</button>
                    <button className="btn btn-danger btn-sm" onClick={async () => report(await setBookingStatus(b.id, 'rejected'), 'Booking rejected.')}>Reject</button>
                  </>}
                  {b.status === 'confirmed' && <button className="btn btn-sm" onClick={async () => report(await setBookingStatus(b.id, 'completed'), 'Marked completed.')}>Mark completed</button>}
                </div>
              </article>
            );
          })}
        </div>
      ) : <p className="empty">No booking requests yet.</p>}
    </section>
  );
}
