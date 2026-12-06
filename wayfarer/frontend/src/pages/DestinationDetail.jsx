import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import PackageCard from '../components/PackageCard.jsx';
import NotFound from './NotFound.jsx';

export default function DestinationDetail() {
  const { id } = useParams();
  const { db, user, isSaved, toggleSaved, notify } = useApp();
  const [active, setActive] = useState(0);
  const d = db.destinations.find((x) => x.id === id);
  if (!d) return <NotFound />;
  const pkgs = db.packages.filter((p) => p.destinationId === d.id && p.status === 'active');

  const save = async () => {
    if (!user) return notify('Log in to save destinations.', 'err');
    const res = await toggleSaved(d.id);
    if (!res.ok) return notify(res.error, 'err');
    notify(res.saved ? `${d.name} saved.` : `${d.name} removed from saved.`);
  };

  return (
    <section className="wrap section">
      <Link to="/destinations" className="back">Back to destinations</Link>
      <div className="detail-head">
        <div>
          <h1>{d.name}</h1>
          <p className="muted">{d.category} · Best time to visit: {d.bestSeason}</p>
        </div>
        {user?.role === 'traveller' && (
          <button className={`btn ${isSaved(d.id) ? '' : 'btn-ghost'}`} onClick={save}>{isSaved(d.id) ? 'Saved' : 'Save destination'}</button>
        )}
      </div>
      <div className="gallery">
        <div className="gallery-main" style={{ backgroundImage: `url(${d.images[active]})` }} />
        <div className="gallery-thumbs">
          {d.images.map((src, i) => (
            <button key={src} className={i === active ? 'on' : ''} onClick={() => setActive(i)} style={{ backgroundImage: `url(${src})` }} aria-label={`Photo ${i + 1}`} />
          ))}
        </div>
      </div>
      <p className="lead">{d.description}</p>

      <h2>Packages in {d.name}</h2>
      {pkgs.length ? <div className="grid">{pkgs.map((p) => <PackageCard key={p.id} p={p} />)}</div> : <p className="empty">No packages listed here yet.</p>}
    </section>
  );
}
