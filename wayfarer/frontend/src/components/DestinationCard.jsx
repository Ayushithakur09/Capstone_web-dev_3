import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';

export default function DestinationCard({ d }) {
  const { user, isSaved, toggleSaved, notify } = useApp();
  const onSave = async (e) => {
    e.preventDefault();
    if (!user) return notify('Log in to save destinations.', 'err');
    if (user.role !== 'traveller') return notify('Only travellers can save destinations.', 'err');
    const res = await toggleSaved(d.id);
    if (!res.ok) return notify(res.error, 'err');
    notify(res.saved ? `${d.name} saved.` : `${d.name} removed from saved.`);
  };
  return (
    <Link to={`/destinations/${d.id}`} className="card dest-card">
      <div className="card-img" style={{ backgroundImage: `url(${d.images[0]})` }}>
        <span className="chip">{d.category}</span>
        {user?.role === 'traveller' && (
          <button className={`heart ${isSaved(d.id) ? 'on' : ''}`} onClick={onSave} aria-label={isSaved(d.id) ? 'Remove from saved' : 'Save destination'}>{isSaved(d.id) ? '♥' : '♡'}</button>
        )}
      </div>
      <div className="card-body">
        <h3>{d.name}</h3>
        <p className="muted">Best time: {d.bestSeason}</p>
      </div>
    </Link>
  );
}
