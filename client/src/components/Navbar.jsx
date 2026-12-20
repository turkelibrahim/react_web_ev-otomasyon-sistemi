import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDevices } from '../features/devices/DeviceContext.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
export default function Navbar({ menuOpen, onToggle }) {
  const { notifications, toast, setToast, error } = useDevices();
  const unread = notifications.filter(note => !note.isRead).length;
  const { user, logout } = useAuth(); const navigate = useNavigate(); const location = useLocation(); const [logoutError, setError] = useState('');
  async function handleLogout() { try { await logout(); navigate('/login', { replace: true }); } catch (err) { setError(err.message); } }
  return <header className="navbar">
    <button className="menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="main-navigation" onClick={onToggle}>{menuOpen ? 'Close menu' : 'Open menu'}</button>
    <span className="navbar-title">Home Automation</span>
    {location.state?.authSuccess && <span role="status">{location.state.authSuccess}</span>}
    <nav className="account-links" aria-label="Account navigation"><Link to="/notifications">Notifications ({unread})</Link><span>{user?.name}</span><button type="button" onClick={handleLogout}>Logout</button></nav>
    {(logoutError || error) && <span role="alert">{logoutError || error}</span>}
    {toast && <div role="status">{toast.message} <button type="button" onClick={() => setToast(null)}>Dismiss</button></div>}
  </header>;
}
