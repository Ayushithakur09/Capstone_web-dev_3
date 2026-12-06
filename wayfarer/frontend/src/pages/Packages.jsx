import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import PackageCard from '../components/PackageCard.jsx';

export default function Packages() {
  const { db } = useApp();
  const [q, setQ] = useState('');
  const [params] = useSearchParams();
  const [dest, setDest] = useState(params.get('dest') || 'all');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('popular');

  let list = db.packages.filter((p) => p.status === 'active');
  list = list.filter((p) => (dest === 'all' || p.destinationId === dest) && p.title.toLowerCase().includes(q.toLowerCase()) && (!maxPrice || p.price <= Number(maxPrice)));
  if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
  if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
  if (sort === 'short') list = [...list].sort((a, b) => a.durationDays - b.durationDays);

  return (
    <section className="wrap section">
      <h1>Packages</h1>
      <div className="toolbar toolbar-grid">
        <input placeholder="Search packages" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search packages" />
        <select value={dest} onChange={(e) => setDest(e.target.value)} aria-label="Destination">
          <option value="all">All destinations</option>
          {db.destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <input type="number" min="0" placeholder="Max price (₹)" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} aria-label="Maximum price" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="popular">Featured</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
          <option value="short">Shortest first</option>
        </select>
      </div>
      {list.length ? <div className="grid">{list.map((p) => <PackageCard key={p.id} p={p} />)}</div> : <p className="empty">No packages match these filters.</p>}
    </section>
  );
}
