import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { fmtDate, today } from '../utils/db.js';
import Field from '../components/Field.jsx';

export default function Trips() {
  const { db, user, createTrip, deleteTrip, notify, report } = useApp();
  const nav = useNavigate();
  const [form, setForm] = useState({ title: '', destinationId: '', startDate: '', endDate: '', travellers: 1 });
  const [errors, setErrors] = useState({});
  const [showForm, setShowForm] = useState(false);
  const trips = db.trips.filter((t) => t.userId === user.id);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.title.trim()) er.title = 'Give your trip a name.';
    if (!form.destinationId) er.destinationId = 'Choose a destination.';
    if (!form.startDate) er.startDate = 'Choose a start date.';
    if (!form.endDate) er.endDate = 'Choose an end date.';
    else if (form.endDate < form.startDate) er.endDate = 'End date must be on or after the start date.';
    if (Number(form.travellers) < 1) er.travellers = 'At least 1 traveller.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const res = await createTrip({ ...form, title: form.title.trim(), travellers: Number(form.travellers) });
    if (!res.ok) {
      if (res.errors) setErrors(res.errors);
      return notify(res.error, 'err');
    }
    notify('Trip created. Add your first activity.');
    nav(`/trips/${res.trip.id}`);
  };

  return (
    <section className="wrap section">
      <div className="row-between">
        <h1>Trip planner</h1>
        <button className="btn" onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'New trip'}</button>
      </div>

      {showForm && (
        <form className="panel form-grid" onSubmit={submit} noValidate>
          <Field label="Trip name" error={errors.title}><input value={form.title} onChange={set('title')} placeholder="Winter break in Manali" /></Field>
          <Field label="Destination" error={errors.destinationId}>
            <select value={form.destinationId} onChange={set('destinationId')}>
              <option value="">Select…</option>
              {db.destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </Field>
          <Field label="Start date" error={errors.startDate}><input type="date" min={today()} value={form.startDate} onChange={set('startDate')} /></Field>
          <Field label="End date" error={errors.endDate}><input type="date" min={form.startDate || today()} value={form.endDate} onChange={set('endDate')} /></Field>
          <Field label="Travellers" error={errors.travellers}><input type="number" min="1" value={form.travellers} onChange={set('travellers')} /></Field>
          <div className="form-actions"><button className="btn">Create trip</button></div>
        </form>
      )}

      {trips.length ? (
        <div className="list">
          {trips.map((t) => {
            const d = db.destinations.find((x) => x.id === t.destinationId);
            return (
              <article className="list-row" key={t.id}>
                <div>
                  <h3><Link to={`/trips/${t.id}`}>{t.title}</Link></h3>
                  <p className="muted">{d?.name} · {fmtDate(t.startDate)} to {fmtDate(t.endDate)} · {t.travellers} traveller(s) · {t.items.length} activities</p>
                </div>
                <div className="actions">
                  <Link className="btn btn-ghost btn-sm" to={`/trips/${t.id}`}>Open itinerary</Link>
                  <button className="btn btn-danger btn-sm" onClick={async () => window.confirm(`Delete “${t.title}”?`) && report(await deleteTrip(t.id), 'Trip deleted.')}>Delete</button>
                </div>
              </article>
            );
          })}
        </div>
      ) : !showForm && <p className="empty">You have no trips yet. Create one to start building a day-wise itinerary.</p>}
    </section>
  );
}
