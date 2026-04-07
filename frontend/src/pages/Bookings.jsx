import { useState } from 'react';
import { mockBookings } from '../data/mockData';

export default function Bookings() {
  const [bookings, setBookings] = useState(mockBookings);
  const [toast, setToast] = useState('');

  const handleCheckIn = (id) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, checkedIn: true } : b))
    );
    setToast('Checked in successfully!');
    setTimeout(() => setToast(''), 3000);
  };

  const handleCancel = (id) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b))
    );
    setToast('Booking cancelled.');
    setTimeout(() => setToast(''), 3000);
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
              <div key={b.id} className="card" style={{ display: 'flex', alignItems: 'center', padding: '20px 24px', cursor: 'default', gap: 20, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <h4 style={{ fontWeight: 700, marginBottom: 4 }}>{b.spaceName}</h4>
                  <p style={{ fontSize: 13, color: '#7a6a5a' }}>
                    {b.date} at {b.time}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {b.checkedIn ? (
                    <span className="badge badge-status-confirmed" style={{ padding: '6px 16px' }}>
                      ✓ Checked In
                    </span>
                  ) : (
                    <button className="btn btn-success" onClick={() => handleCheckIn(b.id)} style={{ fontSize: 13 }}>
                      Check In
                    </button>
                  )}
                  <button className="btn btn-danger" onClick={() => handleCancel(b.id)} style={{ fontSize: 13 }}>
                    Cancel
                  </button>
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
              <div key={b.id} className="card" style={{ display: 'flex', alignItems: 'center', padding: '20px 24px', cursor: 'default', gap: 20, opacity: 0.6, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <h4 style={{ fontWeight: 700, marginBottom: 4 }}>{b.spaceName}</h4>
                  <p style={{ fontSize: 13, color: '#7a6a5a' }}>
                    {b.date} at {b.time}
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
