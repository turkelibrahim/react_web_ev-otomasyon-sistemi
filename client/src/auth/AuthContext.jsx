import { createContext, useContext, useEffect, useRef, useState } from 'react';

const AuthContext = createContext(null);
async function request(path, body) {
  const response = await fetch(`/api/auth/${path}`, body === undefined ? { credentials: 'same-origin' } : {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) { const error = new Error(data.error || 'Request failed'); error.status = response.status; throw error; }
  return data;
}
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const version = useRef(0);
  useEffect(() => { const current = version.current; request('me').then(data => { if (version.current === current) setUser(data.user); }).catch(() => { if (version.current === current) setUser(null); }).finally(() => setLoading(false)); }, []);
  async function login(values) { const data = await request('login', values); version.current++; setUser(data.user); return data.user; }
  async function register(values) { const data = await request('register', values); version.current++; setUser(data.user); return data.user; }
  async function logout() { try { await request('logout', {}); } catch (error) { if (error.status !== 401) throw error; } version.current++; setUser(null); }
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
