import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API_URL } from '../config';
import { timeSlots } from '../data/mockData';

const defaultPhoto = 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&h=400&fit=crop';

export default function SpaceDetail({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [space, setSpace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const fetchSpace = async () => {
      try {
        const res = await fetch(`${API_URL}/spaces/${id}`);
        if (res.ok) {
          const data = await res.json();
          setSpace(data);
        }
      } catch (err) {
        console.error('Failed to fetch space:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSpace();
  }, [id]);

  if (loading) {
    return <div className="page empty-state"><p>Loading...</p></div>;
  }

  if (!space) {
    return (
      <div className="page empty-state">
        <div className="emoji">😕</div>
        <p>Space not found</p>
      </div>
    );
  }

  const isOwner = user && space.createdBy && user.userId === space.createdBy;
  const photo = space.photoUrl || space.photo || defaultPhoto;
  const rating = space.rating || 0;
  const reviewCount = space.reviewCount || 0;
  const amenities = space.amenities || [];

  // Simulated booked slots (since booking service is not your part)
  const getBookedSlots = (date) => {
    const hash = date.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const booked = [];
    for (let i = 0; i < timeSlots.length; i++) {
      if ((hash * (i + 1) * 7) % 5 === 0) booked.push(timeSlots[i]);
    }
    return booked;
  };

  const bookedSlots = selectedDate ? getBookedSlots(selectedDate) : [];
  const fullStars = Math.floor(rating);

  const handleBook = () => {
    if (!selectedDate || !selectedTime) return;
    setShowModal(true);
  };

  const confirmBooking = () => {
    setShowModal(false);
    setToast('Booking confirmed! Check your email for details.');
    setTimeout(() => setToast(''), 3000);
    setSelectedDate('');
    setSelectedTime('');
  };

  return (
    <div className="page" style={{ padding: '16px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <button
          onClick={() => navigate(-1)}
          className="btn btn-secondary"
          style={{ fontSize: 12, padding: '6px 14px' }}
        >
          ← Back
        </button>
        {isOwner && (
          <button
            onClick={async () => {
              if (!window.confirm(`Delete "${space.name}"?`)) return;
              try {
                await fetch(`${API_URL}/spaces/${id}`, { method: 'DELETE' });
                navigate('/spaces');
              } catch (err) {
                console.error(err);
              }
            }}
            className="btn btn-danger"
            style={{ fontSize: 12, padding: '6px 14px' }}
          >
            Delete Space
          </button>
        )}
      </div>

      <div className="card" style={{ cursor: 'default', display: 'flex', flexWrap: 'wrap' }}>
        {/* Left: image + info */}
        <div style={{ flex: '1 1 340px', minWidth: 0 }}>
          <img
            src={photo}
            alt={space.name}
            style={{ width: '100%', height: 180, objectFit: 'cover' }}
          />
          <div style={{ padding: '14px 18px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className="badge badge-type" style={{ fontSize: 11 }}>{space.type}</span>
              <span style={{ fontSize: 12, color: '#7a6a5a' }}>
                <span className="stars">{'★'.repeat(fullStars)}</span> {rating} ({reviewCount})
              </span>
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800, margin: '2px 0' }}>{space.name}</h2>
            <p style={{ color: '#7a6a5a', fontSize: 12, marginBottom: 8 }}>Up to {space.capacity} people</p>
            <p style={{ fontSize: 13, lineHeight: 1.5, color: '#5a4a3a', marginBottom: 10 }}>
              {space.description}
            </p>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {amenities.map((a) => (
                <span key={a} className="badge badge-amenity" style={{ fontSize: 10, padding: '2px 8px' }}>{a}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: booking */}
        <div style={{
          flex: '1 1 320px',
          minWidth: 0,
          background: 'linear-gradient(135deg, #fdf5ee, #fef9f3)',
          padding: '18px 20px',
          borderLeft: '1px solid rgba(180,160,140,0.15)',
        }}>
          <h3 style={{ fontWeight: 700, marginBottom: 12, fontSize: 16 }}>Book This Space</h3>

          <input
            type="date"
            className="input"
            value={selectedDate}
            onChange={(e) => { setSelectedDate(e.target.value); setSelectedTime(''); }}
            min={new Date().toISOString().split('T')[0]}
            style={{ width: '100%', marginBottom: 14, fontSize: 13, padding: '8px 12px' }}
          />

          {selectedDate && (
            <>
              <p style={{ fontSize: 12, color: '#7a6a5a', marginBottom: 6 }}>Select a time slot:</p>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, fontSize: 11, color: '#7a6a5a' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: 'rgba(212,113,59,0.08)', border: '1px solid rgba(212,113,59,0.3)', display: 'inline-block' }} />
                  Available
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: 'linear-gradient(135deg, #d4713b, #e8a065)', display: 'inline-block' }} />
                  Selected
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: '#e8e0d8', display: 'inline-block' }} />
                  Unavailable
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                {timeSlots.map((t) => {
                  const isBooked = bookedSlots.includes(t);
                  const isSelected = selectedTime === t;
                  return (
                    <button
                      key={t}
                      disabled={isBooked}
                      onClick={() => setSelectedTime(t)}
                      className="btn"
                      style={{
                        padding: '4px 10px',
                        fontSize: 11,
                        background: isBooked
                          ? '#e8e0d8'
                          : isSelected
                          ? 'linear-gradient(135deg, #d4713b, #e8a065)'
                          : 'rgba(212, 113, 59, 0.08)',
                        color: isBooked ? '#b0a090' : isSelected ? 'white' : '#d4713b',
                        cursor: isBooked ? 'not-allowed' : 'pointer',
                        textDecoration: isBooked ? 'line-through' : 'none',
                        borderRadius: 10,
                      }}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <button
            className="btn btn-primary"
            onClick={handleBook}
            disabled={!selectedDate || !selectedTime}
            style={{
              width: '100%',
              padding: '10px',
              fontSize: 14,
              opacity: (!selectedDate || !selectedTime) ? 0.5 : 1,
            }}
          >
            {selectedDate && selectedTime
              ? `Book for ${selectedDate} at ${selectedTime}`
              : 'Select date & time to book'}
          </button>
        </div>
      </div>

      {/* Confirmation modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ padding: 24 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 40, marginBottom: 8 }}>🎉</div>
              <h3 style={{ fontWeight: 800, fontSize: 18, marginBottom: 6 }}>Confirm Booking</h3>
              <p style={{ color: '#7a6a5a', fontSize: 13, marginBottom: 16 }}>
                <strong>{space.name}</strong><br />
                {selectedDate} at {selectedTime}
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <button className="btn btn-secondary" style={{ fontSize: 13 }} onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" style={{ fontSize: 13 }} onClick={confirmBooking}>Confirm</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
