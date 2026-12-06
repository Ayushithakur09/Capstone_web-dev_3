import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';

// Sends each role to its own dashboard.
export default function Dashboard() {
  const { user } = useApp();
  return <Navigate to={`/${user.role}`} replace />;
}
