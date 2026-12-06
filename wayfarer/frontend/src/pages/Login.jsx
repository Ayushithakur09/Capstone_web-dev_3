import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Field from '../components/Field.jsx';

export default function Login() {
  const { user, login, notify } = useApp();
  const nav = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);

  if (user) return <Navigate to={from || '/dashboard'} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) return setError('Enter your email and password.');
    const res = await login(form.email, form.password);
    if (!res.ok) return setError(res.error);
    notify(`Welcome back, ${res.user.name.split(' ')[0]}.`);
    nav(from || '/dashboard', { replace: true });
  };

  const fill = (email, password) => setForm({ email, password });

  return (
    <section className="auth">
      <div className="auth-art" style={{ backgroundImage: 'url(https://picsum.photos/seed/wayfarerlogin/900/1100)' }}>
        <div className="auth-art-text">
          <h2>Pick up where your trip left off.</h2>
          <p>Itineraries, bookings and saved places are waiting.</p>
        </div>
      </div>
      <div className="auth-card">
        <h1>Log in</h1>
        {from && <p className="notice">Log in to continue.</p>}
        <form onSubmit={submit} noValidate>
          <Field label="Email">
            <input type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
          </Field>
          <Field label="Password">
            <div className="pw-row">
              <input type={show ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={set('password')} />
              <button type="button" className="link-btn" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </div>
          </Field>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn-block" type="submit">Log in</button>
        </form>
        <p className="auth-switch">New here? <Link to="/register">Create an account</Link></p>

        <details className="demo-box">
          <summary>Demo accounts</summary>
          <div className="demo-list">
            <button type="button" onClick={() => fill('traveller@wayfarer.com', 'traveller123')}>Traveller</button>
            <button type="button" onClick={() => fill('provider@wayfarer.com', 'provider123')}>Provider</button>
            <button type="button" onClick={() => fill('admin@wayfarer.com', 'admin123')}>Admin</button>
          </div>
        </details>
      </div>
    </section>
  );
}
