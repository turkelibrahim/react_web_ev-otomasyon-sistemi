import { Fragment, useEffect, useState } from 'react';
import './admin.css';

async function getData(url, signal) {
  const response = await fetch(url, { credentials: 'same-origin', signal });
  if (!response.ok) throw new Error(`Request failed (HTTP ${response.status}).${response.status === 404 ? ' Check that the backend is up to date and restart it.' : ''}`);
  return response.json();
}

function useAdminData(url) {
  const [state, setState] = useState({ loading: true, error: '', data: [] });
  useEffect(() => {
    const controller = new AbortController();
    getData(url, controller.signal).then(data => setState({ loading: false, error: '', data }))
      .catch(error => { if (error.name !== 'AbortError') setState({ loading: false, error: error.message, data: [] }); });
    return () => controller.abort();
  }, [url]);
  return state;
}

function UserDevices({ userId }) {
  const { loading, error, data } = useAdminData(`/api/admin/users/${userId}/devices`);
  if (loading) return <p role="status">Loading devices...</p>;
  if (error) return <p role="alert">Unable to load devices: {error}</p>;
  if (!data.length) return <p>No devices for this user.</p>;
  return <div className="admin-table"><table><thead><tr><th>ID</th><th>Name</th><th>Type</th><th>Room</th><th>Status</th><th>Settings</th></tr></thead><tbody>{data.map(device => <tr key={device.id}><td>{device.id}</td><td>{device.name}</td><td>{device.type}</td><td>{device.room}</td><td>{device.status}</td><td>{Object.entries(device.settings).map(([key, value]) => <div key={key}>{key}: {String(value)}</div>)}</td></tr>)}</tbody></table></div>;
}

export default function Admin() {
  const users = useAdminData('/api/admin/users');
  const logs = useAdminData('/api/admin/activity-logs');
  const [expanded, setExpanded] = useState(null);
  const date = value => value ? new Date(value).toLocaleString() : '—';
  return <><h1>Admin</h1>
    <section><h2>Registered Users</h2>
      {users.loading ? <p role="status">Loading users...</p> : users.error ? <p role="alert">Unable to load users: {users.error}</p> : !users.data.length ? <p>No users found.</p> :
        <div className="admin-table"><table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Registration date</th><th>Devices</th></tr></thead><tbody>{users.data.map(user => <Fragment key={user.id}><tr><td>{user.id}</td><td>{user.name}</td><td>{user.email}</td><td>{user.role}</td><td>{date(user.createdAt)}</td><td><button type="button" aria-expanded={expanded === user.id} onClick={() => setExpanded(expanded === user.id ? null : user.id)}>{user.deviceCount} {expanded === user.id ? 'Hide' : 'View'} devices</button></td></tr>{expanded === user.id && <tr><td colSpan="6"><UserDevices userId={user.id} /></td></tr>}</Fragment>)}</tbody></table></div>}
    </section>
    <section><h2>System Activity Logs</h2>
      {logs.loading ? <p role="status">Loading activity logs...</p> : logs.error ? <p role="alert">Unable to load activity logs: {logs.error}</p> : !logs.data.length ? <p>No activity logs found.</p> : <div className="admin-table"><table><thead><tr><th>Date and time</th><th>User</th><th>Device</th><th>Activity</th><th>Result</th></tr></thead><tbody>{logs.data.map(log => <tr key={log.id}><td>{date(log.createdAt)}</td><td>{log.user || '—'}</td><td>{log.device || '—'}</td><td>{log.action}</td><td>{log.result || '—'}</td></tr>)}</tbody></table></div>}
    </section>
  </>;
}
