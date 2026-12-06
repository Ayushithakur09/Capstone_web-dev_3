import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Field from '../components/Field.jsx';

export default function Register() {
  const { user, register, notify } = useApp();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '', role: 'traveller' });
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const strength = (() => {
    const p = form.password;
    let s = 0;
    if (p.length >= 6) s++;
    if (p.length >= 10) s++;
    if (/\d/.test(p) && /[a-zA-Z]/.test(p)) s++;
    if (/[^a-zA-Z0-9]/.test(p)) s++;
    return s;
  })();

  const submit = async (e) => {
    e.preventDefault();
    const res = await register(form);
    if (!res.ok) return setErrors(res.errors);
    notify(`Account created. Welcome, ${res.user.name.split(' ')[0]}!`);
    nav('/dashboard', { replace: true });
  };

  return (
    <section className="auth">
      <div className="auth-art" style={{ backgroundImage: 'url(https://picsum.photos/seed/wayfarersignup/900/1100)' }}>
        <div className="auth-art-text">
          <h2>Plan it. Book it. Go.</h2>
          <p>Travellers plan trips and book packages. Providers list tours, stays and activities.</p>
        </div>
      </div>
      <div className="auth-card">
        <h1>Create your account</h1>
        <form onSubmit={submit} noValidate>
          <div className="role-pick" role="radiogroup" aria-label="Account type">
            {[['traveller', 'I’m a traveller', 'Explore, plan and book'], ['provider', 'I’m a provider', 'List packages and services']].map(([val, t, s]) => (
              <button type="button" key={val} role="radio" aria-checked={form.role === val} className={form.role === val ? 'on' : ''} onClick={() => setForm({ ...form, role: val })}>
                <strong>{t}</strong><span>{s}</span>
              </button>
            ))}
          </div>
          <Field label={form.role === 'provider' ? 'Business or full name' : 'Full name'} error={errors.name}>
            <input value={form.name} onChange={set('name')} autoComplete="name" />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" value={form.email} onChange={set('email')} autoComplete="email" />
          </Field>
          <Field label="Phone (optional)" error={errors.phone} hint="10 digits">
            <input inputMode="numeric" value={form.phone} onChange={set('phone')} autoComplete="tel" maxLength={10} />
          </Field>
          <Field label="Password" error={errors.password} hint="At least 6 characters, with letters and numbers">
            <div className="pw-row">
              <input type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete="new-password" />
              <button type="button" className="link-btn" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </div>
            {form.password && (
              <div className="meter" aria-hidden="true">
                {[1, 2, 3, 4].map((n) => <i key={n} className={n <= strength ? `on s${strength}` : ''} />)}
              </div>
            )}
          </Field>
          <Field label="Confirm password" error={errors.confirm}>
            <input type={show ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
          </Field>
          {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
          <button className="btn btn-block" type="submit">Create account</button>
        </form>
        <p className="auth-switch">Already registered? <Link to="/login">Log in</Link></p>
      </div>
    </section>
  );
}
