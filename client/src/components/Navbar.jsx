import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink
          to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
          className="brand"
        >
          Harvee <span>E-Learning</span>
        </NavLink>

        <nav className="nav-links">
          {user.role === 'admin' ? (
            <>
              <NavLink to="/admin/dashboard">Dashboard</NavLink>
              <NavLink to="/admin/courses">Manage Courses</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/student/dashboard">Dashboard</NavLink>
              <NavLink to="/student/courses">Browse Courses</NavLink>
              <NavLink to="/student/history">Test History</NavLink>
            </>
          )}
        </nav>

        <div className="nav-user">
          <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{user.name}</span>
          <span className="role-pill">{user.role}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
