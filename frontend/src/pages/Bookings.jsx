import { useState, useEffect } from 'react';
import { API_URL } from '../config';

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const user = JSON.parse(localStorage.getItem('user') || '{}');


  const fetchBookings = async () => {
    try {
      const res = await fetch(`${API_URL}/bookings?userId=${user.userId}`);
      const data = await res.json();
      setBookings(data.bookings || []);
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCheckIn = async (bookingId, spaceName) => {
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/checkin`, { method: 'PUT' });
      if (!res.ok) throw new Error('Failed to check in the booking');
      setToast(`"${spaceName}" checked in.`);
      fetchBookings();
    } catch (err) {
      setToast(err.message);
    }
    setTimeout(() => setToast(''), 3000);
  };

  const handleCancel = async (bookingId, spaceName) => {
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/cancel`, { method: 'PUT' });
      if (!res.ok) throw new Error('Failed to cancel bookings');
      setToast(`"${spaceName}" cancelled.`);
      fetchBookings();
    } catch (err) {
      setToast(err.message);
    }
    setTimeout(() => setToast(''), 3000);
  };

  const formatTime = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const active = bookings.filter((b) => b.status === 'confirmed');
  const past = bookings.filter((b) => b.status === 'cancelled');

  return (
    <div className="page">
      <h1 className="section-title">My Bookings</h1>
      <p className="section-subtitle"><span>Manage your upcoming reservations</span></p>

      {active.length === 0 && past.length === 0 && (
        <div className="empty-state">
          <div className="emoji">📭</div>
          <p>No bookings yet. Go find a space!</p>
        </div>
      )}

      {active.length > 0 && (
        <>
          <h3 style={{ fontWeight: 700, marginBottom: 16, fontSize: 16, color: '#5a4a3a' }}>
            Upcoming ({active.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 36 }}>
            {active.map((b) => (
              <div key={b.bookingId} className="card" style={{ display: 'flex', alignItems: 'center', padding: '20px 24px', cursor: 'default', gap: 20, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <h4 style={{ fontWeight: 700, marginBottom: 4 }}>{b.spaceName || b.spaceId || 'Unknown Space'}</h4>
                  <p style={{ fontSize: 13, color: '#7a6a5a' }}>
                    {formatTime(b.startTime)} ~ {formatTime(b.endTime)}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {b.checkedIn ? (
                    <span className="badge badge-status-confirmed" style={{ padding: '6px 16px' }}>
                      ✓ Checked In
                    </span>
                  ) : (
                    <button className="btn btn-success" onClick={() => handleCheckIn(b.bookingId, b.spaceName)} style={{ fontSize: 13 }}>
                      Check In
                    </button>
                  )}
                  {!b.checkedIn && (
                    <button className="btn btn-danger" onClick={() => handleCancel(b.bookingId, b.spaceName)} style={{ fontSize: 13 }}>
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {past.length > 0 && (
        <>
          <h3 style={{ fontWeight: 700, marginBottom: 16, fontSize: 16, color: '#5a4a3a' }}>
            Cancelled ({past.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {past.map((b) => (
              <div key={b.bookingId} className="card" style={{ display: 'flex', alignItems: 'center', padding: '20px 24px', cursor: 'default', gap: 20, opacity: 0.6, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <h4 style={{ fontWeight: 700, marginBottom: 4 }}>{b.spaceName}</h4>
                  <p style={{ fontSize: 13, color: '#7a6a5a' }}>
                    {formatTime(b.startTime)} ~ {formatTime(b.endTime)}
                  </p>
                </div>
                <span className="badge badge-status-cancelled" style={{ padding: '6px 16px' }}>
                  Cancelled
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
