import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { fmtDate, money, img } from '../utils/db.js';
import PackageForm from '../components/PackageForm.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Field from '../components/Field.jsx';

const TABS = ['Reports', 'Users', 'Destinations', 'Packages', 'Bookings', 'Reviews'];
const STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];

function DestinationForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial ? { ...initial, imagesText: initial.images.join('\n') } : { name: '', category: '', bestSeason: '', description: '', imagesText: '' });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = 'Enter a name.';
    if (!f.category.trim()) er.category = 'Enter a category.';
    if (!f.description.trim()) er.description = 'Add a short description.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const images = f.imagesText.split('\n').map((s) => s.trim()).filter(Boolean);
    onSave({ ...(initial ? { id: initial.id } : {}), name: f.name.trim(), category: f.category.trim(), bestSeason: f.bestSeason.trim(), description: f.description.trim(), images: images.length ? images : [img(f.name.replace(/\W/g, '') || 'dest')] });
  };
  return (
    <form className="panel form-grid" onSubmit={submit} noValidate>
      <h3 className="span-all">{initial ? 'Edit destination' : 'New destination'}</h3>
      <Field label="Name" error={errors.name}><input value={f.name} onChange={set('name')} /></Field>
      <Field label="Category" error={errors.category}><input value={f.category} onChange={set('category')} placeholder="Beach, Mountain…" /></Field>
      <Field label="Best time to visit"><input value={f.bestSeason} onChange={set('bestSeason')} placeholder="Oct – Mar" /></Field>
      <Field label="Description" error={errors.description}><textarea rows="3" value={f.description} onChange={set('description')} /></Field>
      <Field label="Image URLs" hint="One per line"><textarea rows="3" value={f.imagesText} onChange={set('imagesText')} /></Field>
      <div className="form-actions"><button className="btn">Save destination</button><button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export default function AdminDashboard() {
  const a = useApp();
  const { db, user, notify } = a;
  const [tab, setTab] = useState('Reports');
  const [editing, setEditing] = useState(null);

  const revenue = db.bookings.filter((b) => ['confirmed', 'completed'].includes(b.status) && b.paymentStatus === 'paid').reduce((s, b) => s + b.total, 0);
  const byStatus = STATUSES.map((s) => [s, db.bookings.filter((b) => b.status === s).length]);
  const topPkgs = db.packages.map((p) => ({ p, n: db.bookings.filter((b) => b.packageId === p.id && ['confirmed', 'completed'].includes(b.status)).length })).sort((x, y) => y.n - x.n).slice(0, 5);

  // Shows a toast for an action result and returns true when it worked.
  const handle = (res, okMsg) => {
    const ok = res?.ok !== false;
    notify(ok ? okMsg : res.error, ok ? 'ok' : 'err');
    return ok;
  };
  const switchTab = (t) => { setTab(t); setEditing(null); };

  return (
    <section className="wrap section">
      <h1>Admin dashboard</h1>
      <div className="pills" role="tablist">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`pill ${tab === t ? 'on' : ''}`} onClick={() => switchTab(t)}>{t}</button>)}
      </div>

      {tab === 'Reports' && (
        <>
          <div className="stats">
            <div className="stat"><strong>{db.users.length}</strong><span>Users</span></div>
            <div className="stat"><strong>{db.destinations.length}</strong><span>Destinations</span></div>
            <div className="stat"><strong>{db.packages.length}</strong><span>Packages</span></div>
            <div className="stat"><strong>{db.bookings.length}</strong><span>Bookings</span></div>
            <div className="stat"><strong>{money(revenue)}</strong><span>Test revenue (paid, confirmed)</span></div>
            <div className="stat"><strong>{db.reviews.length}</strong><span>Reviews</span></div>
          </div>
          <div className="two-col even">
            <div className="panel"><h3>Bookings by status</h3>{byStatus.map(([s, n]) => (
              <div className="bar-row" key={s}><span>{s}</span><div className="bar"><i style={{ width: `${db.bookings.length ? (n / db.bookings.length) * 100 : 0}%` }} /></div><b>{n}</b></div>
            ))}</div>
            <div className="panel"><h3>Most booked packages</h3>{topPkgs.map(({ p, n }) => <p className="row-between" key={p.id}><span>{p.title}</span><b>{n}</b></p>)}</div>
          </div>
        </>
      )}

      {tab === 'Users' && (
        <div className="list">
          {db.users.map((u) => (
            <article className="list-row" key={u.id}>
              <div><h3>{u.name}</h3><p className="muted">{u.email} · {u.role} · joined {fmtDate(u.createdAt)}</p></div>
              <div className="actions">
                {u.blocked && <StatusBadge status="blocked" />}
                {u.id !== user.id && <>
                  <button className="btn btn-ghost btn-sm" onClick={async () => handle(await a.setUserBlocked(u.id, !u.blocked), u.blocked ? 'User unblocked.' : 'User blocked.')}>{u.blocked ? 'Unblock' : 'Block'}</button>
                  <button className="btn btn-danger btn-sm" onClick={async () => window.confirm(`Delete ${u.name}?`) && handle(await a.deleteUser(u.id), 'User deleted.')}>Delete</button>
                </>}
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'Destinations' && (
        <>
          {!editing && <button className="btn" onClick={() => setEditing('new')}>Add destination</button>}
          {editing && <DestinationForm initial={editing === 'new' ? null : editing} onSave={async (d) => { if (handle(await a.saveDestination(d), 'Destination saved.')) setEditing(null); }} onCancel={() => setEditing(null)} />}
          <div className="list">
            {db.destinations.map((d) => (
              <article className="list-row" key={d.id}>
                <div><h3><Link to={`/destinations/${d.id}`}>{d.name}</Link></h3><p className="muted">{d.category} · {d.bestSeason}</p></div>
                <div className="actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(d)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={async () => window.confirm(`Delete ${d.name}?`) && handle(await a.deleteDestination(d.id), 'Destination deleted.')}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {tab === 'Packages' && (
        <>
          {editing && <PackageForm initial={editing === 'new' ? null : editing} destinations={db.destinations} onSave={async (p) => { if (handle(await a.savePackage({ ...p, providerId: p.providerId || user.id }), 'Package saved.')) setEditing(null); }} onCancel={() => setEditing(null)} />}
          {!editing && <button className="btn" onClick={() => setEditing('new')}>Add package</button>}
          <div className="list">
            {db.packages.map((p) => {
              const prov = db.users.find((u) => u.id === p.providerId);
              return (
                <article className="list-row" key={p.id}>
                  <div><h3><Link to={`/packages/${p.id}`}>{p.title}</Link></h3><p className="muted">by {prov?.name || 'unknown'} · {money(p.price)} · {p.durationDays} days</p></div>
                  <div className="actions">
                    <StatusBadge status={p.status} />
                    <button className="btn btn-ghost btn-sm" onClick={async () => handle(await a.savePackage({ id: p.id, status: p.status === 'active' ? 'inactive' : 'active' }), 'Package status changed.')}>{p.status === 'active' ? 'Deactivate' : 'Activate'}</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditing(p)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={async () => window.confirm(`Delete ${p.title}?`) && handle(await a.deletePackage(p.id), 'Package deleted.')}>Delete</button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {tab === 'Bookings' && (
        db.bookings.length ? (
          <div className="list">
            {db.bookings.map((b) => {
              const pk = db.packages.find((p) => p.id === b.packageId);
              const t = db.users.find((u) => u.id === b.userId);
              return (
                <article className="list-row" key={b.id}>
                  <div><h3><Link to={`/bookings/${b.id}`}>{b.bookingRef}</Link> · {pk?.title}</h3><p className="muted">{t?.name} · {fmtDate(b.startDate)} · {money(b.total)} · payment {b.paymentStatus}</p></div>
                  <label className="inline-select">Status
                    <select value={b.status} onChange={async (e) => handle(await a.setBookingStatus(b.id, e.target.value), 'Booking status updated.')}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                </article>
              );
            })}
          </div>
        ) : <p className="empty">No bookings yet.</p>
      )}

      {tab === 'Reviews' && (
        db.reviews.length ? (
          <div className="list">
            {db.reviews.map((r) => {
              const pk = db.packages.find((p) => p.id === r.packageId);
              return (
                <article className="list-row" key={r.id}>
                  <div><h3>{pk?.title}</h3><p>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} by {r.userName}</p><p className="muted">{r.comment}</p></div>
                  <button className="btn btn-danger btn-sm" onClick={async () => handle(await a.deleteReview(r.id), 'Review removed.')}>Remove</button>
                </article>
              );
            })}
          </div>
        ) : <p className="empty">No reviews yet.</p>
      )}
    </section>
  );
}
