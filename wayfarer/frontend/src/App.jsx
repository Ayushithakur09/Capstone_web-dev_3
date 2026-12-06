import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Toast from './components/Toast.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Destinations from './pages/Destinations.jsx';
import DestinationDetail from './pages/DestinationDetail.jsx';
import Packages from './pages/Packages.jsx';
import PackageDetail from './pages/PackageDetail.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import TravellerDashboard from './pages/TravellerDashboard.jsx';
import ProviderDashboard from './pages/ProviderDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import Trips from './pages/Trips.jsx';
import TripPlanner from './pages/TripPlanner.jsx';
import Checkout from './pages/Checkout.jsx';
import BookingDetail from './pages/BookingDetail.jsx';
import MyBookings from './pages/MyBookings.jsx';
import Saved from './pages/Saved.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/destinations/:id" element={<DestinationDetail />} />
          <Route path="/packages" element={<Packages />} />
          <Route path="/packages/:id" element={<PackageDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/traveller" element={<ProtectedRoute roles={['traveller']}><TravellerDashboard /></ProtectedRoute>} />
          <Route path="/provider" element={<ProtectedRoute roles={['provider']}><ProviderDashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />

          <Route path="/trips" element={<ProtectedRoute roles={['traveller']}><Trips /></ProtectedRoute>} />
          <Route path="/trips/:id" element={<ProtectedRoute roles={['traveller']}><TripPlanner /></ProtectedRoute>} />
          <Route path="/checkout/:packageId" element={<ProtectedRoute roles={['traveller']}><Checkout /></ProtectedRoute>} />
          <Route path="/bookings" element={<ProtectedRoute roles={['traveller']}><MyBookings /></ProtectedRoute>} />
          <Route path="/bookings/:id" element={<ProtectedRoute roles={['traveller', 'provider', 'admin']}><BookingDetail /></ProtectedRoute>} />
          <Route path="/saved" element={<ProtectedRoute roles={['traveller']}><Saved /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <Toast />
    </>
  );
}
