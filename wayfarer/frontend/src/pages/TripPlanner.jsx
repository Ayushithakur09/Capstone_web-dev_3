import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { fmtDate, addDays } from '../utils/db.js';
import Field from '../components/Field.jsx';
import NotFound from './NotFound.jsx';

const blank = { dayNumber: 1, title: '', location: '', time: '', notes: '' };

export default function TripPlanner() {
  const { id } = useParams();
  const { db, user, addItem, updateItem, deleteItem, moveItem, notify, report } = useApp();
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const trip = db.trips.find((t) => t.id === id && t.userId === user.id);
  if (!trip) return <NotFound />;

  const dest = db.destinations.find((d) => d.id === trip.destinationId);
  const days = Math.max(1, Math.round((new Date(trip.endDate) - new Date(trip.startDate)) / 86400000) + 1);
  const bookings = db.bookings.filter((b) => b.tripId === trip.id);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.title.trim()) er.title = 'What are you doing?';
    if (Number(form.dayNumber) < 1 || Number(form.dayNumber) > days) er.dayNumber = `Day must be between 1 and ${days}.`;
    setErrors(er);
    if (Object.keys(er).length) return;
    const data = { ...form, dayNumber: Number(form.dayNumber), title: form.title.trim() };
    const res = editing ? await updateItem(trip.id, editing, data) : await addItem(trip.id, data);
    if (!report(res, editing ? 'Activity updated.' : 'Activity added.')) return setErrors(res.errors || {});
    setEditing(null);
    setForm({ ...blank, dayNumber: data.dayNumber });
  };

  const startEdit = (it) => {
    setEditing(it.id);
    setForm({ dayNumber: it.dayNumber, title: it.title, location: it.location, time: it.time, notes: it.notes });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dayList = Array.from({ length: days }, (_, i) => i + 1);

  return (
    <section className="wrap section">
      <Link to="/trips" className="back">All trips</Link>
      <div className="detail-head">
        <div>
          <h1>{trip.title}</h1>
          <p className="muted">{dest?.name} · {fmtDate(trip.startDate)} to {fmtDate(trip.endDate)} · {days} day(s) · {trip.travellers} traveller(s)</p>
        </div>
        <Link className="btn" to={dest ? `/packages?dest=${dest.id}` : '/packages'}>Find a package</Link>
      </div>

      {bookings.length > 0 && (
        <div className="panel">
          <h3>Bookings for this trip</h3>
          {bookings.map((b) => {
            const pk = db.packages.find((p) => p.id === b.packageId);
            return <p key={b.id}><Link to={`/bookings/${b.id}`}>{b.bookingRef}</Link> · {pk?.title} · {b.status}</p>;
          })}
        </div>
      )}

      <form className="panel form-grid" onSubmit={submit} noValidate>
        <h3 className="span-all">{editing ? 'Edit activity' : 'Add an activity'}</h3>
        <Field label="Day" error={errors.dayNumber}>
          <select value={form.dayNumber} onChange={set('dayNumber')}>
            {dayList.map((n) => <option key={n} value={n}>Day {n} · {fmtDate(addDays(trip.startDate, n - 1))}</option>)}
          </select>
        </Field>
        <Field label="Activity" error={errors.title}><input value={form.title} onChange={set('title')} placeholder="Visit Amber Fort" /></Field>
        <Field label="Place"><input value={form.location} onChange={set('location')} placeholder="Amer, Jaipur" /></Field>
        <Field label="Time"><input type="time" value={form.time} onChange={set('time')} /></Field>
        <Field label="Notes"><textarea rows="2" value={form.notes} onChange={set('notes')} placeholder="Tickets, things to carry…" /></Field>
        <div className="form-actions">
          <button className="btn">{editing ? 'Save changes' : 'Add activity'}</button>
          {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</button>}
        </div>
      </form>

      <h2>Itinerary</h2>
      <div className="timeline">
        {dayList.map((n) => {
          const items = trip.items.filter((i) => i.dayNumber === n);
          return (
            <div className="day" key={n}>
              <h3>Day {n}<small>{fmtDate(addDays(trip.startDate, n - 1))}</small></h3>
              {items.length ? items.map((it, idx) => (
                <article className="item" key={it.id}>
                  <div className="item-time">{it.time || '—'}</div>
                  <div className="item-main">
                    <strong>{it.title}</strong>
                    {it.location && <span className="muted"> · {it.location}</span>}
                    {it.notes && <p className="small">{it.notes}</p>}
                  </div>
                  <div className="actions">
                    <button className="icon-btn" disabled={idx === 0} onClick={async () => { const r = await moveItem(trip.id, it.id, -1); if (!r.ok) notify(r.error, 'err'); }} aria-label="Move up">↑</button>
                    <button className="icon-btn" disabled={idx === items.length - 1} onClick={async () => { const r = await moveItem(trip.id, it.id, 1); if (!r.ok) notify(r.error, 'err'); }} aria-label="Move down">↓</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(it)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={async () => report(await deleteItem(trip.id, it.id), 'Activity removed.')}>Remove</button>
                  </div>
                </article>
              )) : <p className="muted small">Nothing planned for this day.</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
