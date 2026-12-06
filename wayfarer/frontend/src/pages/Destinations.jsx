import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import DestinationCard from '../components/DestinationCard.jsx';

export default function Destinations() {
  const { db } = useApp();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const cat = params.get('cat') || 'All';
  const categories = ['All', ...new Set(db.destinations.map((d) => d.category))];

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v && v !== 'All') next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  const list = db.destinations.filter((d) => {
    const hay = `${d.name} ${d.category} ${d.description}`.toLowerCase();
    return (cat === 'All' || d.category === cat) && hay.includes(q.toLowerCase());
  });

  return (
    <section className="wrap section">
      <h1>Destinations</h1>
      <div className="toolbar">
        <input placeholder="Search by name or keyword" value={q} onChange={(e) => setParam('q', e.target.value)} aria-label="Search destinations" />
        <div className="pills">
          {categories.map((c) => (
            <button key={c} className={`pill ${cat === c ? 'on' : ''}`} onClick={() => setParam('cat', c)}>{c}</button>
          ))}
        </div>
      </div>
      {list.length ? (
        <div className="grid">{list.map((d) => <DestinationCard key={d.id} d={d} />)}</div>
      ) : (
        <p className="empty">No destinations match. Clear the search or pick another category.</p>
      )}
    </section>
  );
}
