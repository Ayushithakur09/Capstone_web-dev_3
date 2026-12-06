import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { money } from '../utils/db.js';
import { Stars } from './Stars.jsx';

export default function PackageCard({ p }) {
  const { db, avgRating } = useApp();
  const dest = db.destinations.find((d) => d.id === p.destinationId);
  const r = avgRating(p.id);
  return (
    <Link to={`/packages/${p.id}`} className="card pkg-card">
      <div className="card-img" style={{ backgroundImage: `url(${p.images[0]})` }}>
        <span className="chip">{p.durationDays} days</span>
      </div>
      <div className="card-body">
        <p className="muted small">{dest?.name}</p>
        <h3>{p.title}</h3>
        <div className="row-between">
          <span className="price">{money(p.price)}<small> / person</small></span>
          {r.count > 0 ? <span className="small"><Stars value={r.avg} size={14} /> {r.avg.toFixed(1)}</span> : <span className="muted small">No reviews yet</span>}
        </div>
      </div>
    </Link>
  );
}
