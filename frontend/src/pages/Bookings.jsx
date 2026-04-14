import { useState, useEffect } from 'react';
import { API_URL } from '../config';

export default function Bookings({ onDismiss, onNotificationsUpdate }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');


  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reviewedBookingIds, setReviewedBookingIds] = useState(new Set());

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const fetchBookings = async () => {
    try {
      const res = await fetch(`${API_URL}/bookings?userId=${user.userId}`);
      const data = await res.json();
      const items = data.bookings || [];
      setBookings(items);

      // Sync red dot count immediately
      if (onNotificationsUpdate) {
        const count = items.filter(
          (b) => (b.status === 'released' || b.status === 'completed') && !b.notificationRead
        ).length;
        onNotificationsUpdate(count);
      }
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviewedBookings = async () => {
    try {
      const res = await fetch(`${API_URL}/reviews?userId=${user.userId}`);
      const data = await res.json();
      const ids = new Set((data.reviews || []).map(r => r.bookingId));
      setReviewedBookingIds(ids);
    } catch (err) {
      console.error('Failed to fetch reviewed bookings:', err);
    }
  };

  useEffect(() => {
    fetchBookings();
    fetchReviewedBookings();
  }, []);


  const handleCheckIn = async (bookingId, spaceName) => {
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/checkin`, { method: 'PUT' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setToast(`"${spaceName}" checked in successfully!`);
      fetchBookings();
    } catch (err) {
      if (err.message.includes('not started')) {
        setToast('Your booking has not started yet.');
      } else if (err.message.includes('5 minutes')) {
        setToast('Check-in window has closed. You must check in within 5 minutes of start time.');
      } else {
        setToast(err.message);
      }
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

  const handleSubmitReview = async () => {
    try {
      const res = await fetch(`${API_URL}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.userId,
          spaceId: reviewTarget.spaceId,
          spaceName: reviewTarget.spaceName,
          bookingId: reviewTarget.bookingId,
          rating: reviewForm.rating,
          comment: reviewForm.comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to review');
      setToast('Review submitted!');
      setShowReviewModal(false);
      fetchReviewedBookings();
    } catch (err) {
      setToast(err.message);
    }
    setReviewForm({ rating: 5, comment: '' });
    setTimeout(() => setToast(''), 3000);
  };

  const handleDismiss = async (bookingId) => {
    // Instant UI update — hide this notification and decrement red dot
    setBookings((prev) => prev.map((b) =>
      b.bookingId === bookingId ? { ...b, notificationRead: true } : b
    ));
    if (onDismiss) onDismiss();

    // Persist to backend
    try {
      await fetch(`${API_URL}/bookings/${bookingId}/dismiss`, { method: 'PUT' });
    } catch (err) {
      console.error('Failed to dismiss notification:', err);
    }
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

  const getNotificationMessage = (booking) => {
    if (booking.status === 'released') {
      const hist = (booking.statusHistory || []).find(h => h.status === 'released');
      if (hist?.reason === 'no_show') {
        return `Your booking for "${booking.spaceName}" was released — you didn't check in within 5 minutes.`;
      }
      return `Your booking for "${booking.spaceName}" was released.`;
    }
    if (booking.status === 'completed') {
      return `Your session at "${booking.spaceName}" has ended. Time's up!`;
    }
    return null;
  };

  // System notifications: released or completed bookings not yet dismissed
  const notifications = bookings.filter(
    (b) => (b.status === 'released' || b.status === 'completed') && !b.notificationRead
  );

  const active = bookings.filter((b) => b.status === 'confirmed');
  const past = bookings.filter((b) => b.status === 'cancelled' || b.status === 'released' || b.status === 'completed');

  return (
    <div className="page">
      <h1 className="section-title">My Bookings</h1>
      <p className="section-subtitle"><span>Manage your upcoming reservations</span></p>

      {active.length === 0 && past.length === 0 && notifications.length === 0 && (
        <div className="empty-state">
          <div className="emoji">📭</div>
          <p>No bookings yet. Go find a space!</p>
        </div>
      )}

      {/* System Notifications */}
      {notifications.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontWeight: 700, marginBottom: 12, fontSize: 16, color: '#5a4a3a' }}>
            Notifications ({notifications.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {notifications.map((b) => (
              <div key={b.bookingId} style={{
                display: 'flex',
                alignItems: 'center',
                padding: '14px 20px',
                background: 'linear-gradient(135deg, #fff7ed, #fef3c7)',
                borderRadius: 16,
                border: '1px solid #fcd34d',
                gap: 12,
              }}>
                <span style={{ fontSize: 20 }}>⚠️</span>
                <span style={{ flex: 1, fontSize: 13, color: '#92400e', fontWeight: 500 }}>
                  {getNotificationMessage(b)}
                </span>
                <button
                  onClick={() => handleDismiss(b.bookingId)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 18,
                    color: '#92400e',
                    padding: '0 4px',
                    lineHeight: 1,
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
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

                  {b.checkedIn && (
                    reviewedBookingIds.has(b.bookingId) ? (
                      <span className="badge badge-status-confirmed" style={{ padding: '6px 16px' }}>
                        ✓ Reviewed
                      </span>
                    ) : (
                      <button className="btn btn-primary" style={{ fontSize: 13 }}
                        onClick={() => { setReviewTarget(b); setShowReviewModal(true); }}>
                        Write a Review
                      </button>
                    )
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
            Past ({past.length})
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
                <span className={`badge ${b.status === 'cancelled' ? 'badge-status-cancelled' : b.status === 'released' ? 'badge-status-cancelled' : 'badge-status-confirmed'}`} style={{ padding: '6px 16px' }}>
                  {b.status === 'cancelled' ? 'Cancelled' : b.status === 'released' ? 'Released' : 'Completed'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {showReviewModal && reviewTarget && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" style={{ padding: 24 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontWeight: 800, fontSize: 18, marginBottom: 4, textAlign: 'center' }}>Write a Review</h3>
            <p style={{ textAlign: 'center', color: '#7a6a5a', fontSize: 13, marginBottom: 16 }}>{reviewTarget.spaceName}</p>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: '#7a6a5a', marginBottom: 6, display: 'block' }}>Rating</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                    style={{
                      fontSize: 22, background: 'none', border: 'none', cursor: 'pointer',
                      color: star <= reviewForm.rating ? '#d4713b' : '#ccc'
                    }}>
                    ★
                  </button>
                ))}
              </div>
            </div>

            <textarea className="input" placeholder="Share your experience..."
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              rows={4} style={{ width: '100%', resize: 'vertical', marginBottom: 16 }} />

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => { setShowReviewModal(false); setReviewForm({ rating: 5, comment: '' }); }}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSubmitReview}>Submit</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
