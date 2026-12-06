import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="wrap empty">
      <h1>Page not found</h1>
      <p>That route does not exist. Head back to the destinations.</p>
      <Link to="/" className="btn">Go home</Link>
    </section>
  );
}
