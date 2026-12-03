import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../api/client';
import ErrorBanner from '../../components/ErrorBanner';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    adminSecret: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    const next = {};
    if (form.name.trim().length < 2) {
      next.name = 'Name must be at least 2 characters.';
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (form.role === 'admin' && !form.adminSecret.trim()) {
      next.adminSecret = 'Admin registration secret is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      };
      if (form.role === 'admin') {
        payload.adminSecret = form.adminSecret.trim();
      }
      const user = await register(payload);
      navigate(user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard', {
        replace: true,
      });
    } catch (err) {
      setApiError(extractErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Create Account</h1>
        <p className="subtitle" style={{ marginBottom: '1.25rem' }}>
          Join Harvee E-Learning Platform
        </p>

        <ErrorBanner message={apiError} onClose={() => setApiError('')} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              className="form-control"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Aarav Sharma"
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              className="form-control"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              className="form-control"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reg-role">Account Role</label>
            <select
              id="reg-role"
              className="form-control"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="student">Student</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {form.role === 'admin' && (
            <div className="form-group">
              <label htmlFor="reg-secret">Admin Secret</label>
              <input
                id="reg-secret"
                type="password"
                className="form-control"
                value={form.adminSecret}
                onChange={(e) => setForm({ ...form, adminSecret: e.target.value })}
                placeholder="Enter admin registration secret"
              />
              {errors.adminSecret && <span className="field-error">{errors.adminSecret}</span>}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={submitting}
          >
            {submitting ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p style={{ marginTop: '1rem', fontSize: '0.9rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
