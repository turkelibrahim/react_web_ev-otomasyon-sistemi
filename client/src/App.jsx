import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import ProtectedRoute from './auth/ProtectedRoute.jsx';
import AppLayout from './components/AppLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Devices from './pages/Devices.jsx';
import Automations from './pages/Automations.jsx';
import Notifications from './pages/Notifications.jsx';
import Admin from './pages/Admin.jsx';
import NotFound from './pages/NotFound.jsx';
export default function App() {
  return <BrowserRouter><AuthProvider><Routes>
    <Route element={<ProtectedRoute />}><Route element={<AppLayout />}>
      <Route path="/" element={<Dashboard />} /><Route path="/devices" element={<Devices />} />
      <Route path="/automations" element={<Automations />} /><Route path="/notifications" element={<Notifications />} />
      <Route element={<ProtectedRoute admin />}><Route path="/admin" element={<Admin />} /></Route>
    </Route></Route>
    <Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} />
    <Route path="*" element={<NotFound />} />
  </Routes></AuthProvider></BrowserRouter>;
}
