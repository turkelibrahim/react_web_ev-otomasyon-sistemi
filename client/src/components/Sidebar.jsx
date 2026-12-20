import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

const links = [
  ['/devices', 'Devices'], ['/automations', 'Automations'],
  ['/notifications', 'Notifications'],
];

export default function Sidebar({ menuOpen, onNavigate }) {
  const { user } = useAuth();
  const visibleLinks = user?.role === 'ADMIN' ? [...links, ['/admin', 'Admin']] : links;
  return (
    <aside id="main-navigation" className={`sidebar${menuOpen ? ' is-open' : ''}`}>
      <p className="sidebar-title">Home Automation</p>
      <nav aria-label="Main navigation">
        {visibleLinks.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate}>
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
