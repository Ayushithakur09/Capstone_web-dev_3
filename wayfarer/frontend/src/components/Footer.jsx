import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <div>
          <strong>Wayfarer</strong>
          <p>Student project. Payments are simulated and no card details are stored.</p>
        </div>
        <div className="footer-links">
          <Link to="/destinations">Destinations</Link>
          <Link to="/packages">Packages</Link>
        </div>
      </div>
    </footer>
  );
}
