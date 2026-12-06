import { useState } from 'react';
import Field from './Field.jsx';
import { img } from '../utils/db.js';

// Create/edit form for a package (used by provider and admin dashboards).
export default function PackageForm({ initial, destinations, onSave, onCancel }) {
  const [f, setF] = useState(
    initial
      ? { ...initial, inclusionsText: initial.inclusions.join('\n'), imagesText: initial.images.join('\n') }
      : { title: '', destinationId: '', durationDays: 3, price: '', capacity: 10, status: 'active', description: '', inclusionsText: '', imagesText: '' }
  );
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.title.trim()) er.title = 'Enter a title.';
    if (!f.destinationId) er.destinationId = 'Choose a destination.';
    if (!(Number(f.durationDays) >= 1)) er.durationDays = 'At least 1 day.';
    if (!(Number(f.price) > 0)) er.price = 'Enter a price above 0.';
    if (!(Number(f.capacity) >= 1)) er.capacity = 'Capacity must be at least 1.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const images = f.imagesText.split('\n').map((s) => s.trim()).filter(Boolean);
    onSave({
      ...(initial ? { id: initial.id } : {}),
      providerId: initial?.providerId,
      title: f.title.trim(), destinationId: f.destinationId, durationDays: Number(f.durationDays),
      price: Number(f.price), capacity: Number(f.capacity), status: f.status, description: f.description.trim(),
      inclusions: f.inclusionsText.split('\n').map((s) => s.trim()).filter(Boolean),
      images: images.length ? images : [img(f.title.trim().replace(/\W/g, '') || 'pkg')],
    });
  };

  return (
    <form className="panel form-grid" onSubmit={submit} noValidate>
      <h3 className="span-all">{initial ? 'Edit package' : 'New package'}</h3>
      <Field label="Title" error={errors.title}><input value={f.title} onChange={set('title')} /></Field>
      <Field label="Destination" error={errors.destinationId}>
        <select value={f.destinationId} onChange={set('destinationId')}>
          <option value="">Select…</option>
          {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </Field>
      <Field label="Duration (days)" error={errors.durationDays}><input type="number" min="1" value={f.durationDays} onChange={set('durationDays')} /></Field>
      <Field label="Price per person (₹)" error={errors.price}><input type="number" min="0" value={f.price} onChange={set('price')} /></Field>
      <Field label="Seats per departure" error={errors.capacity}><input type="number" min="1" value={f.capacity} onChange={set('capacity')} /></Field>
      <Field label="Availability">
        <select value={f.status} onChange={set('status')}><option value="active">Active (bookable)</option><option value="inactive">Inactive (hidden)</option></select>
      </Field>
      <Field label="Description"><textarea rows="3" value={f.description} onChange={set('description')} /></Field>
      <Field label="Inclusions" hint="One per line"><textarea rows="3" value={f.inclusionsText} onChange={set('inclusionsText')} /></Field>
      <Field label="Image URLs" hint="One per line. Leave empty for a placeholder."><textarea rows="3" value={f.imagesText} onChange={set('imagesText')} /></Field>
      <div className="form-actions">
        <button className="btn">{initial ? 'Save package' : 'Add package'}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
