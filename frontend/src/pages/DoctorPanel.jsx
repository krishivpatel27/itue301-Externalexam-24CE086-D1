import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

function initialsFor(name) {
  return (name || '?')
    .replace('Dr.', '')
    .trim()
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function DoctorPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState('');

  useEffect(() => {
    let ignore = false;
    async function loadDoctors() {
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load doctors');
        if (!ignore) setDoctors(data.doctors || []);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    if (role === 'doctor') loadDoctors();
    return () => {
      ignore = true;
    };
  }, [role]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleToggle = async (id) => {
    setError('');
    setTogglingId(id);
    try {
      const res = await fetch(`${API_URL}/doctors/${id}`, {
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
        setError(data.message || 'Unable to update availability.');
        return;
      }

      setDoctors((prev) =>
        prev.map((doc) => (doc._id === data.doctor._id ? data.doctor : doc))
      );
    } catch {
      setError('Unable to update availability. Please try again.');
    } finally {
      setTogglingId('');
    }
  };

  return (
    <div>
      <div className="page-head">
        <h2>Doctor Panel</h2>
        <p className="page-sub">Clinic controls for doctors.</p>
      </div>

      {error && <p className="error-msg">{error}</p>}

      <div className="panel-placeholder">
        <strong>Status updates workspace:</strong> advance appointments through booked → checked-in →
        in-consultation → completed, and toggle doctor availability below.
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <strong>{doctors.length}</strong>
          <span>Doctors</span>
        </div>
        <div className="stat-card">
          <strong>{doctors.filter((d) => d.isAvailable).length}</strong>
          <span>Available</span>
        </div>
        <div className="stat-card">
          <strong>{doctors.filter((d) => !d.isAvailable).length}</strong>
          <span>Unavailable</span>
        </div>
        <div className="stat-card">
          <strong>
            ₹
            {doctors.length
              ? Math.round(doctors.reduce((sum, d) => sum + d.consultationFee, 0) / doctors.length)
              : 0}
          </strong>
          <span>Avg. fee</span>
        </div>
      </div>

      <h3>Doctor Availability</h3>
      {loading && <p className="loading-text">Loading doctors...</p>}

      {!loading && (
        <div className="doctor-grid">
          {doctors.map((doc) => (
            <div className="card doctor-card" key={doc._id}>
              <div className="doctor-top">
                <span className="doctor-avatar">{initialsFor(doc.name)}</span>
                <div>
                  <h3>{doc.name}</h3>
                  <p className="spec">{doc.specialization}</p>
                </div>
              </div>
              <p className="doc-fee">₹{doc.consultationFee}</p>
              <span className={`avail-badge ${doc.isAvailable ? 'on' : 'off'}`}>
                {doc.isAvailable ? 'Available' : 'Unavailable'}
              </span>
              <button
                type="button"
                className="btn-toggle"
                disabled={togglingId === doc._id}
                onClick={() => handleToggle(doc._id)}
              >
                {togglingId === doc._id ? 'Updating...' : 'Toggle Availability'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
