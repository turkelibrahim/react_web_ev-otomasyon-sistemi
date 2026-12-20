import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
export default function AuthForm({ registration = false }) {
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const auth = useAuth(); const navigate = useNavigate(); const location = useLocation();
  async function submit(event) {
    event.preventDefault(); setError('');
    if ((registration && !name.trim()) || !email.trim() || (registration && (password.length < 8 || new TextEncoder().encode(password).length > 72))) { setError('Enter a name, valid email and password of at least 8 characters (maximum 72 bytes).'); return; }
    setBusy(true);
    try {
      const user = registration ? await auth.register({ name, email, password }) : await auth.login({ email, password });
      const from = location.state?.from;
      const destination = ['/devices', '/automations', '/notifications'].includes(from) || (from === '/admin' && user.role === 'ADMIN') ? from : '/devices';
      navigate(destination, { replace: true, state: { authSuccess: registration ? 'Account created successfully.' : 'Logged in successfully.' } });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <main className="standalone-page"><h1>{registration ? 'Register' : 'Login'}</h1>
    <form className="auth-form" onSubmit={submit}>
      {registration && <label>Name<input value={name} onChange={e => setName(e.target.value)} maxLength={100} autoComplete="name" required /></label>}
      <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} autoComplete="email" required /></label>
      <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={registration ? 8 : undefined} autoComplete={registration ? 'new-password' : 'current-password'} required /></label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy}>{busy ? 'Please wait...' : registration ? 'Create account' : 'Login'}</button>
    </form>
    <p>{registration ? <>Already have an account? <Link to="/login" state={location.state}>Login</Link></> : <>Need an account? <Link to="/register" state={location.state}>Register</Link></>}</p>
  </main>;
}
