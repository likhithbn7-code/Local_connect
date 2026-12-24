import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  function closeMenu() {
    setMenuOpen(false);
  }

  function handleLogout() {
    logout();
    closeMenu();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark">
            <span className="material-symbols-outlined">location_on</span>
          </span>
          <span>Local Connect</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          <span className="material-symbols-outlined">{menuOpen ? 'close' : 'menu'}</span>
        </button>

        <div className={`nav-menu ${menuOpen ? 'open' : ''}`}>
          <nav className="nav-links" aria-label="Primary navigation">
            <NavLink to="/explore" className="nav-link" onClick={closeMenu}>
              Explore Services
            </NavLink>
            {isAuthenticated && user?.role === 'provider' && (
              <NavLink to="/provider/dashboard" className="nav-link" onClick={closeMenu}>
                Provider Portal
              </NavLink>
            )}
            {isAuthenticated && (user?.role === 'customer' || user?.role === 'provider') && (
              <NavLink to="/requests" className="nav-link" onClick={closeMenu}>
                Requests
              </NavLink>
            )}
            {isAuthenticated && (
              <NavLink to="/profile" className="nav-link" onClick={closeMenu}>
                Profile
              </NavLink>
            )}
          </nav>

          <div className="nav-actions">
            {isAuthenticated ? (
              <>
                <span className="badge badge-amber" style={{ textTransform: 'capitalize' }}>
                  {user?.role}
                </span>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/auth" className="btn btn-outline btn-sm" onClick={closeMenu}>
                  Sign In
                </Link>
                <Link to="/role-selection" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
