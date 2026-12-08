import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '';

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        <span className="brand-dot">+</span>
        MediSlot
      </Link>
      <div className="nav-links">
        {!token ? (
          <Link to="/" className={pathname === '/' ? 'active' : undefined}>
            Login
          </Link>
        ) : (
          <>
            {role === 'patient' && (
              <>
                <Link to="/book" className={pathname === '/book' ? 'active' : undefined}>
                  Book Appointment
                </Link>
                <Link
                  to="/my-appointments"
                  className={pathname === '/my-appointments' ? 'active' : undefined}
                >
                  My Appointments
                </Link>
              </>
            )}
            {role === 'doctor' && (
              <Link to="/doctor" className={pathname === '/doctor' ? 'active' : undefined}>
                Doctor Panel
              </Link>
            )}
            <span className="nav-user">
              {initials && <span className="avatar">{initials}</span>}
              <span>{user?.name}</span>
              {role && <span className="role-badge">{role}</span>}
            </span>
            <button type="button" className="btn-logout" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
