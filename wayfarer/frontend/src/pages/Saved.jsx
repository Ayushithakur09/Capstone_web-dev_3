import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import DestinationCard from '../components/DestinationCard.jsx';

export default function Saved() {
  const { db, user } = useApp();
  const ids = db.saved.filter((s) => s.userId === user.id).map((s) => s.destinationId);
  const list = db.destinations.filter((d) => ids.includes(d.id));
  return (
    <section className="wrap section">
      <h1>Saved destinations</h1>
      {list.length ? <div className="grid">{list.map((d) => <DestinationCard key={d.id} d={d} />)}</div> : (
        <p className="empty">Nothing saved yet. Tap the heart on a destination to keep it here. <Link to="/destinations">Browse destinations</Link></p>
      )}
    </section>
  );
}
