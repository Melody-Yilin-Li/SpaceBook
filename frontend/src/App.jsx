import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Spaces from './pages/Spaces';
import SpaceDetail from './pages/SpaceDetail';
import Bookings from './pages/Bookings';
import Login from './pages/Login';
import Profile from './pages/Profile';
import { API_URL } from './config';
import './App.css';

export default function App() {
  const [user, setUser] = useState(null);
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      setUser(JSON.parse(stored));
    }
  }, []);

  // Poll for system notifications (released / completed bookings)
  useEffect(() => {
    if (!user) return;
    const check = async () => {
      try {
        const res = await fetch(`${API_URL}/bookings?userId=${user.userId}`);
        const data = await res.json();
        const bookings = data.bookings || [];
        const systemEvents = bookings.filter(
          (b) => (b.status === 'released' || b.status === 'completed') && !b.notificationRead
        );
        setNotificationCount(systemEvents.length);
      } catch (e) {
        /* ignore */
      }
    };
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  return (
    <>
      <Navbar user={user} onLogout={handleLogout} notificationCount={notificationCount} />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/spaces" element={<Spaces user={user} />} />
        <Route path="/spaces/:id" element={<SpaceDetail user={user} />} />
        <Route path="/bookings" element={<Bookings onDismiss={() => setNotificationCount((c) => Math.max(0, c - 1))} onNotificationsUpdate={setNotificationCount} />} />
        <Route path="/login" element={<Login user={user} onLogin={handleLogin} />} />
        <Route path="/profile" element={<Profile user={user} onLogin={handleLogin} />} />
      </Routes>
    </>
  );
}
