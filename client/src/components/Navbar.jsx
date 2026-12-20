import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
export default function Navbar({ menuOpen, onToggle }) {
  const { user, logout } = useAuth(); const navigate = useNavigate(); const location = useLocation(); const [error, setError] = useState('');
  async function handleLogout() { try { await logout(); navigate('/login', { replace: true }); } catch (err) { setError(err.message); } }
  return <header className="navbar">
    <button className="menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="main-navigation" onClick={onToggle}>{menuOpen ? 'Close menu' : 'Open menu'}</button>
    <span className="navbar-title">Home Automation</span>
    {location.state?.authSuccess && <span role="status">{location.state.authSuccess}</span>}
    <nav className="account-links" aria-label="Account navigation"><span>{user?.name}</span><button type="button" onClick={handleLogout}>Logout</button></nav>
    {error && <span role="alert">{error}</span>}
  </header>;
}
