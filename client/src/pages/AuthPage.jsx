import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
    } catch (err) {
      setError(err.message);
      if (err.details) {
        setFieldErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card auth-card" onSubmit={onSubmit} noValidate>
      <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
      {error && <div className="alert">{error}</div>}

      {isRegister && (
        <label>
          Name
          <input name="name" value={form.name} onChange={onChange} autoComplete="name" />
          {fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
        </label>
      )}
      <label>
        Email
        <input name="email" type="email" value={form.email} onChange={onChange} autoComplete="email" />
        {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          value={form.password}
          onChange={onChange}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
        />
        {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
        {isRegister && <small className="muted">At least 8 characters</small>}
      </label>

      <button className="btn" disabled={submitting}>
        {submitting ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
      </button>
      <p className="muted">
        {isRegister ? 'Already have an account?' : 'New here?'}{' '}
        <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
      </p>
    </form>
  );
}
