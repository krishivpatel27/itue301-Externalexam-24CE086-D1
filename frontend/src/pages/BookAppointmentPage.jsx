import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');
  const [doctorSearch, setDoctorSearch] = useState('');
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedNo, setBookedNo] = useState('');

  useEffect(() => {
    let ignore = false;
    async function loadDoctors() {
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load doctors');
        if (!ignore) {
          setDoctors(data.doctors || []);
          const firstAvailable = (data.doctors || []).find((d) => d.isAvailable) || data.doctors?.[0];
          if (firstAvailable) setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoadingDoctors(false);
      }
    }
    loadDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derive payable fee during render from selected doctor and visit type
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : '___';

  // Client-side search over the already-fetched doctor list (no new API request)
  const filteredDoctors = doctors.filter((doc) =>
    `${doc.name} ${doc.specialization}`.toLowerCase().includes(doctorSearch.trim().toLowerCase())
  );

  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, used for min=

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.errors ? data.errors.join('; ') : data.message || 'Could not book appointment');
        return;
      }

      setBookedNo(data.appointment.appointmentNo);
    } catch {
      setError('Unable to book appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-head">
        <h2>Book Appointment</h2>
        <p className="page-sub">Pick a doctor, date and slot — the fee updates live as you choose.</p>
      </div>

      <div className="book-layout">
        <div className="card">
          {loadingDoctors && <p className="loading-text">Loading doctors...</p>}
        {error && <p className="error-msg">{error}</p>}
        {bookedNo && (
          <p className="success-msg success-panel">
            Appointment confirmed! Your appointment number is{' '}
            <span className="appt-no">{bookedNo}</span>
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="doctorSearch">Search doctors</label>
            <input
              id="doctorSearch"
              type="text"
              placeholder="Search by name or specialization…"
              value={doctorSearch}
              onChange={(e) => setDoctorSearch(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="doctor">Doctor</label>
            <select
              id="doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
            >
              <option value="">-- Select a doctor --</option>
              {filteredDoctors.map((doc) => (
                <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                  {doc.name} ({doc.specialization}) - ₹{doc.consultationFee}
                  {!doc.isAvailable ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="date">Date</label>
            <input
              id="date"
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="timeSlot">Time Slot</label>
            <select
              id="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="visitType">Visit Type</label>
            <select
              id="visitType"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
            >
              <option value="in-person">In-Person</option>
              <option value="video">Video (20% off)</option>
            </select>
          </div>

          <p className="fee-preview">
            Payable fee: ₹{payableFee}
            {selectedDoctor && visitType === 'video' && (
              <span className="fee-note">
                <span className="strike">₹{selectedDoctor.consultationFee}</span> · 20% video discount applied
              </span>
            )}
            {selectedDoctor && visitType === 'in-person' && (
              <span className="fee-note">
                {selectedDoctor.name} · {selectedDoctor.specialization}
              </span>
            )}
          </p>

            <button type="submit" className="btn-primary" disabled={submitting || loadingDoctors}>
              {submitting ? 'Booking...' : 'Book Appointment'}
            </button>
          </form>
        </div>

        <aside className="card summary-card">
          <h3>Appointment Summary</h3>
          <div className="summary-row">
            <span>Doctor</span>
            <strong>{selectedDoctor ? selectedDoctor.name : '—'}</strong>
          </div>
          <div className="summary-row">
            <span>Specialization</span>
            <strong>{selectedDoctor ? selectedDoctor.specialization : '—'}</strong>
          </div>
          <div className="summary-row">
            <span>Date</span>
            <strong>{date || 'Select a date'}</strong>
          </div>
          <div className="summary-row">
            <span>Time slot</span>
            <strong>{timeSlot}</strong>
          </div>
          <div className="summary-row">
            <span>Visit type</span>
            <strong>{visitType}</strong>
          </div>
          <div className="summary-row">
            <span>Consultation fee</span>
            <strong>{selectedDoctor ? `₹${selectedDoctor.consultationFee}` : '—'}</strong>
          </div>
          {selectedDoctor && visitType === 'video' && (
            <div className="summary-row">
              <span>Video discount (20%)</span>
              <strong>−₹{selectedDoctor.consultationFee - payableFee}</strong>
            </div>
          )}
          <div className="summary-total">
            <span>Payable fee</span>
            <strong>₹{payableFee}</strong>
          </div>
          <p className="summary-note">
            The fee is calculated from the selected doctor and visit type, and confirmed by the server
            when you book.
          </p>
        </aside>
      </div>
    </div>
  );
}
