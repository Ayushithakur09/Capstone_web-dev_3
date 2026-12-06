import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';

export default function Navbar() {
  const { user, logout, notify } = useApp();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const close = () => setOpen(false);

  const links = [
    ['/destinations', 'Destinations'],
    ['/packages', 'Packages'],
  ];
  if (user?.role === 'traveller') links.push(['/trips', 'Trip planner'], ['/bookings', 'My bookings'], ['/saved', 'Saved']);
  if (user) links.push(['/dashboard', 'Dashboard']);

  const doLogout = () => {
    logout();
    close();
    notify('You have been logged out.');
    nav('/');
  };

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark" aria-hidden="true">W</span>Wayfarer
        </Link>
        <button className="nav-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
        <nav className={`nav-links ${open ? 'open' : ''}`}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} onClick={close} className={({ isActive }) => (isActive ? 'active' : '')}>{label}</NavLink>
          ))}
          <span className="nav-spacer" />
          {user ? (
            <>
              <NavLink to="/profile" onClick={close} className="nav-user">{user.name.split(' ')[0]} <small>{user.role}</small></NavLink>
              <button className="btn btn-ghost btn-sm" onClick={doLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm" onClick={close}>Log in</Link>
              <Link to="/register" className="btn btn-sm" onClick={close}>Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
