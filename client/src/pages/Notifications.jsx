import { useDevices } from '../features/devices/DeviceContext.jsx';
export default function Notifications() {
  const { notifications, markRead } = useDevices();
  return <><h1>Notifications</h1>{notifications.length === 0 ? <p>No notifications yet.</p> : <ul>{notifications.map(note => <li key={note.id}>
    <p>{note.message}</p><small>{new Date(note.createdAt).toLocaleString()} {note.isRead ? ' · Read' : ' · Unread'}</small>
    {!note.isRead && <button type="button" onClick={() => markRead(note.id)}>Mark as read</button>}
  </li>)}</ul>}</>;
}
