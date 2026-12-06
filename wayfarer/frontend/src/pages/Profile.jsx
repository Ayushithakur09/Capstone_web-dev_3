import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import Field from '../components/Field.jsx';

export default function Profile() {
  const { user, updateProfile, changePassword, notify, report } = useApp();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', preferences: user.preferences || '' });
  const [errors, setErrors] = useState({});
  const [pw, setPw] = useState({ old: '', next: '' });
  const [pwErr, setPwErr] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = 'Enter your name.';
    if (form.phone && !/^\d{10}$/.test(form.phone)) er.phone = 'Phone must be 10 digits.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const res = await updateProfile({ name: form.name.trim(), phone: form.phone, preferences: form.preferences });
    if (!res.ok && res.errors) setErrors(res.errors);
    report(res, 'Profile saved.');
  };

  const savePw = async (e) => {
    e.preventDefault();
    const res = await changePassword(pw.old, pw.next);
    if (!res.ok) return setPwErr(res.error);
    setPwErr(''); setPw({ old: '', next: '' }); notify('Password updated.');
  };

  return (
    <section className="wrap section narrow">
      <h1>Profile and settings</h1>
      <form className="panel" onSubmit={save} noValidate>
        <p className="muted">{user.email} · {user.role}</p>
        <Field label="Name" error={errors.name}><input value={form.name} onChange={set('name')} /></Field>
        <Field label="Phone" error={errors.phone}><input inputMode="numeric" maxLength={10} value={form.phone} onChange={set('phone')} /></Field>
        {user.role === 'traveller' && (
          <Field label="Travel preferences" hint="For example: mountains, budget stays, vegetarian food">
            <textarea rows="3" value={form.preferences} onChange={set('preferences')} />
          </Field>
        )}
        <button className="btn">Save profile</button>
      </form>

      <form className="panel" onSubmit={savePw}>
        <h3>Change password</h3>
        <Field label="Current password"><input type="password" autoComplete="current-password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} /></Field>
        <Field label="New password"><input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
        {pwErr && <p className="form-error" role="alert">{pwErr}</p>}
        <button className="btn">Update password</button>
      </form>
    </section>
  );
}
