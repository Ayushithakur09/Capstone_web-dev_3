import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import DestinationCard from '../components/DestinationCard.jsx';
import PackageCard from '../components/PackageCard.jsx';

export default function Home() {
  const { db, user } = useApp();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const pkgs = db.packages.filter((p) => p.status === 'active').slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Your next trip, planned day by day.</h1>
          <p>Browse destinations, build an itinerary, then book a package with a provider. All in one place.</p>
          <form className="hero-search" onSubmit={(e) => { e.preventDefault(); nav(`/destinations?q=${encodeURIComponent(q)}`); }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Goa, mountains, heritage…" aria-label="Search destinations" />
            <button className="btn">Search</button>
          </form>
          {!user && <p className="small">New to Wayfarer? <Link to="/register">Create an account</Link> to plan and book.</p>}
        </div>
        <div className="hero-ticket" aria-hidden="true">
          <div className="ticket-top">
            <span>Booking ref</span><strong>WF-7K2QXA</strong>
          </div>
          <div className="ticket-route"><b>DEL</b><i /><b>GOI</b></div>
          <div className="ticket-bottom">
            <div><span>Package</span><strong>Goa Beach Escape</strong></div>
            <div><span>Status</span><strong>confirmed</strong></div>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="row-between"><h2>Destinations</h2><Link to="/destinations">See all</Link></div>
        <div className="grid">{db.destinations.slice(0, 3).map((d) => <DestinationCard key={d.id} d={d} />)}</div>
      </section>

      <section className="wrap section">
        <div className="row-between"><h2>Popular packages</h2><Link to="/packages">See all</Link></div>
        <div className="grid">{pkgs.map((p) => <PackageCard key={p.id} p={p} />)}</div>
      </section>

      <section className="wrap section steps">
        <h2>How it works</h2>
        <ol>
          <li><strong>Create an account</strong><span>Sign up as a traveller or a provider.</span></li>
          <li><strong>Explore</strong><span>Compare destinations, seasons and packages.</span></li>
          <li><strong>Plan</strong><span>Add day-wise activities, notes and places to a trip.</span></li>
          <li><strong>Book</strong><span>Pick dates, pay with the test checkout, get a reference.</span></li>
          <li><strong>Review</strong><span>After you travel, rate the package.</span></li>
        </ol>
      </section>
    </>
  );
}
