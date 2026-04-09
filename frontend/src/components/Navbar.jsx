import { NavLink } from 'react-router-dom';

export default function Navbar({ user, onLogout }) {
  console.log('user role in Navbar:', user?.role);
  return (
    <nav className="navbar">
      <NavLink to="/" className="navbar-brand">SpaceBook</NavLink>
      <div className="navbar-links">
        <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
          Home
        </NavLink>
        <NavLink to="/spaces" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Spaces
        </NavLink>
        <NavLink to="/bookings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          My Bookings
        </NavLink>
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              fontSize: 13,
              fontWeight: 700,
              color: '#d4713b',
              padding: '6px 12px',
              background: 'rgba(212,113,59,0.1)',
              borderRadius: 16,
            }}>
              Hi, {user.name}
            </span>
            <button
              onClick={onLogout}
              className="nav-link"
              style={{ fontSize: 13 }}
            >
              Logout
            </button>
          </div>
        ) : (
          <NavLink to="/login" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Login
          </NavLink>
        )}
      </div>
    </nav>
  );
}
