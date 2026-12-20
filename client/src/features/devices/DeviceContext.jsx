import { createContext, useContext, useEffect, useRef, useState } from 'react';
const DeviceContext = createContext(null);
async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, { credentials: 'same-origin', ...options, headers: { 'Content-Type': 'application/json', ...options.headers }, ...(options.body ? { body: JSON.stringify(options.body) } : {}) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
export function DeviceProvider({ children }) {
  const [devices, setDevices] = useState([]); const [rules, setRules] = useState([]);
  const [notifications, setNotifications] = useState([]); const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const newest = useRef(null); const generation = useRef(0);
  async function refresh() {
    const current = ++generation.current;
    try {
      const [d, r, n] = await Promise.all([request('/devices'), request('/automations'), request('/notifications')]);
      if (current !== generation.current) return;
      setDevices(d); setRules(r); setNotifications(n); setError('');
      if (newest.current !== null && n.length && n[0].id > newest.current) setToast(n[0]);
      newest.current = n.length ? n[0].id : 0;
    } catch (err) { if (current === generation.current) setError(err.message); }
    finally { if (current === generation.current) setLoading(false); }
  }
  useEffect(() => { refresh(); const timer = setInterval(refresh, 5000); return () => { clearInterval(timer); generation.current++; }; }, []);
  async function mutate(path, method, body) { const result = await request(path, { method, ...(body ? { body } : {}) }); await refresh(); return result; }
  const saveDevice = device => mutate(device.id ? `/devices/${device.id}` : '/devices', device.id ? 'PUT' : 'POST', device);
  const removeDevice = id => mutate(`/devices/${id}`, 'DELETE');
  const saveRule = rule => mutate(rule.id ? `/automations/${rule.id}` : '/automations', rule.id ? 'PUT' : 'POST', { ...rule, triggerConfig: rule.triggerType === 'TIME' ? { ...rule.triggerConfig, timeZone: rule.triggerConfig.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone } : rule.triggerConfig });
  const removeRule = id => mutate(`/automations/${id}`, 'DELETE');
  const markRead = id => mutate(`/notifications/${id}`, 'PATCH', {});
  return <DeviceContext.Provider value={{ devices, rules, notifications, toast, setToast, loading, error, saveDevice, removeDevice, saveRule, removeRule, markRead, refresh }}>{children}</DeviceContext.Provider>;
}
export const useDevices = () => useContext(DeviceContext);
