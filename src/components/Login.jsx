import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: 'admin@bistroflow.ph',
    password: 'password123',
    role: 'Staff',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (isRegister) {
        await register(form);
        setSuccess('Account registered! You can now log in.');
        setIsRegister(false);
      } else {
        await login(form.email, form.password);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>BistroFlow F&amp;B</h1>
        <p className="subtitle">Food &amp; Beverages Management System</p>
        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}
        <form onSubmit={handleSubmit} className="form-stack">
          {isRegister && (
            <>
              <label>
                Full Name
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Juan Dela Cruz"
                />
              </label>
              <label>
                Role
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="Staff">Staff</option>
                  <option value="Cashier">Cashier</option>
                  <option value="Admin">Admin</option>
                </select>
              </label>
            </>
          )}
          <label>
            Email Address
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          <button type="submit" className="btn primary">
            {isRegister ? 'Create Staff Account' : 'Sign In (JWT)'}
          </button>
        </form>
        <button
          type="button"
          className="btn link"
          onClick={() => {
            setIsRegister(!isRegister);
            setError('');
            setSuccess('');
          }}
        >
          {isRegister ? 'Already have an account? Sign In' : 'Need a staff account? Register'}
        </button>
        {!isRegister && <p className="hint">Demo credentials: admin@bistroflow.ph / password123</p>}
      </div>
    </div>
  );
}
