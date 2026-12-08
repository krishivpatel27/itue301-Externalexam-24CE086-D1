import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [doctorSearch, setDoctorSearch] = useState('');

  useEffect(() => {
    let ignore = false;
    async function fetchMyAppointments() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!res.ok) {
          throw new Error('Request failed');
        }

        const data = await res.json();
        if (!ignore) {
          setAppointments(data.appointments || []);
        }
      } catch {
        if (!ignore) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchMyAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;
    if (!window.confirm(`Cancel appointment ${appointmentNo}?`)) return;

    try {
      const res = await fetch(`${API_URL}/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to cancel appointment.');
        return;
      }

      setAppointments((prev) =>
        prev.map((a) => (a._id === data.appointment._id ? data.appointment : a))
      );
    } catch {
      setError('Unable to cancel appointment. Please try again.');
    }
  };

  const countFor = (status) => appointments.filter((a) => a.status === status).length;

  // Status + visit-type + doctor-search filters combine on the already-fetched array
  const filtered = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (typeFilter === 'All' || a.visitType === typeFilter) &&
      (a.doctorId?.name || '').toLowerCase().includes(doctorSearch.trim().toLowerCase())
  );

  return (
    <div>
      <div className="page-head">
        <h2>My Appointments</h2>
        <p className="page-sub">Track every booking from booked to completed.</p>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <strong>{appointments.length}</strong>
          <span>Total visits</span>
        </div>
        <div className="stat-card">
          <strong>{countFor('booked')}</strong>
          <span>Booked</span>
        </div>
        <div className="stat-card">
          <strong>{countFor('completed')}</strong>
          <span>Completed</span>
        </div>
        <div className="stat-card">
          <strong>{countFor('cancelled')}</strong>
          <span>Cancelled</span>
        </div>
      </div>

      <div className="filters">
        <div className="filter-grow">
          <label htmlFor="statusFilter">Status</label>
          <select
            id="statusFilter"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses ({appointments.length})</option>
            <option value="booked">booked ({countFor('booked')})</option>
            <option value="checked-in">checked-in ({countFor('checked-in')})</option>
            <option value="in-consultation">in-consultation ({countFor('in-consultation')})</option>
            <option value="completed">completed ({countFor('completed')})</option>
            <option value="cancelled">cancelled ({countFor('cancelled')})</option>
          </select>
        </div>

        <div className="filter-grow">
          <label htmlFor="typeFilter">Visit Type</label>
          <select
            id="typeFilter"
            aria-label="Filter by visit type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Visit Types</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </div>

        <div className="filter-grow">
          <label htmlFor="doctorSearch">Doctor</label>
          <input
            id="doctorSearch"
            className="search-input"
            type="text"
            placeholder="Search doctor name…"
            value={doctorSearch}
            onChange={(e) => setDoctorSearch(e.target.value)}
          />
        </div>
      </div>

      {loading && (
        <>
          <p className="loading-text">Loading appointments...</p>
          <div className="skeleton-card" aria-hidden="true" />
          <div className="skeleton-card" aria-hidden="true" />
        </>
      )}
      {error && <p className="error-msg">{error}</p>}

      {!loading && !error && appointments.length === 0 && (
        <div className="card empty-state">
          <p className="empty-title">No appointments yet</p>
          <p>Book your first appointment and it will appear here.</p>
        </div>
      )}

      {!loading && !error && appointments.length > 0 && filtered.length === 0 && (
        <div className="card empty-state">
          <p className="empty-title">No appointments found.</p>
          <p>Try a different status, visit type or doctor search.</p>
        </div>
      )}

      {!loading && (
        <div className="appointments-grid">
          {filtered.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Unknown doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
