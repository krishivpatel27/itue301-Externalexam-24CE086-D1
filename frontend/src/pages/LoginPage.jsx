import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister ? { name, email, phone, password } : { email, password };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.errors ? data.errors.join('; ') : data.message || 'Authentication failed');
        return;
      }

      if (isRegister) {
        setMessage('Registration successful. You can now sign in.');
        setIsRegister(false);
        setPassword('');
        return;
      }

      login(data.user, data.token);
      navigate(data.user?.role === 'doctor' ? '/doctor' : '/my-appointments');
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <section className="login-hero">
        <span className="hero-badge">MediSlot Clinic</span>
        <h1>Your clinic visit, organised in minutes.</h1>
        <p>Book an appointment with a specialist, track it through your visit, and join by video when that suits you better.</p>
        <ul className="hero-features">
          <li>Transparent fees — video visits at 20% off</li>
          <li>Live status: booked → checked-in → completed</li>
          <li>No more double-booked time slots</li>
        </ul>
        <div className="hero-stats">
          <div className="hero-stat">
            <strong>8</strong>
            <span>slots every day</span>
          </div>
          <div className="hero-stat">
            <strong>20%</strong>
            <span>off video visits</span>
          </div>
          <div className="hero-stat">
            <strong>5</strong>
            <span>visit statuses tracked</span>
          </div>
        </div>
      </section>

      <div className="card login-card">
        <h2>{isRegister ? 'Patient Registration' : 'MediSlot Login'}</h2>

        {error && <p className="error-msg">{error}</p>}
        {message && <p className="success-msg">{message}</p>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone (10 digits)</label>
                <input
                  id="phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  pattern="\d{10}"
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Please wait...' : isRegister ? 'Register' : 'Login'}
          </button>
        </form>

        <p style={{ marginTop: '1rem' }}>
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setIsRegister((prev) => !prev);
              setError('');
              setMessage('');
            }}
          >
            {isRegister ? 'Already have an account? Login' : 'New patient? Create an account'}
          </button>
        </p>
      </div>
    </div>
  );
}
