import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../auth';
import { Field, useToast } from '../ui';

const shake = { x: [0, -10, 10, -8, 8, 0], transition: { duration: 0.4 } };

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-wrap">
      <motion.div className="card auth-card" initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45 }}>
        <h1>{title}</h1>
        <p className="muted" style={{ margin: '6px 0 22px' }}>{subtitle}</p>
        {children}
        <p className="small muted center" style={{ marginTop: 20 }}>{footer}</p>
      </motion.div>
    </div>
  );
}

export function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [errKey, setErrKey] = useState(0);

  if (user) return <Navigate to="/app" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) {
      setError('Enter your email and password');
      setErrKey((k) => k + 1);
      return;
    }
    setBusy(true);
    try {
      const u = await login(form.email.trim(), form.password);
      toast(`Welcome back, ${u.name.split(' ')[0]}!`);
      nav(loc.state?.from || '/app', { replace: true });
    } catch (err) {
      setError(err.message);
      setErrKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your stock and sales." footer={<>New here? <Link to="/register" style={{ color: 'var(--accent-dark)', fontWeight: 700 }}>Create an account</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        <Field label="Email"><input className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@business.com" /></Field>
        <Field label="Password"><input className="input" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" /></Field>
        {error && <motion.div key={errKey} className="form-error" animate={shake}>{error}</motion.div>}
        <motion.button whileTap={{ scale: 0.97 }} className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy ? <span className="spinner" /> : 'Log in'}
        </motion.button>
        <div className="demo-box">
          Demo accounts (password <b>password123</b>):{' '}
          <button type="button" onClick={() => setForm({ email: 'admin@demo.com', password: 'password123' })}>Admin</button> ·{' '}
          <button type="button" onClick={() => setForm({ email: 'staff@demo.com', password: 'password123' })}>Staff</button>
        </div>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/app" replace />;

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (form.password.length < 6) e.password = 'Use at least 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const u = await register({ ...form, email: form.email.trim() });
      toast(`Account created. You're signed in as ${u.role}.`);
      nav('/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <AuthShell title="Create your account" subtitle="The first account becomes the administrator." footer={<>Already registered? <Link to="/login" style={{ color: 'var(--accent-dark)', fontWeight: 700 }}>Log in</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        <Field label="Full name" error={errors.name}><input className={`input ${errors.name ? 'invalid' : ''}`} value={form.name} onChange={set('name')} autoComplete="name" /></Field>
        <Field label="Email" error={errors.email}><input className={`input ${errors.email ? 'invalid' : ''}`} type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
        <Field label="Password" error={errors.password}><input className={`input ${errors.password ? 'invalid' : ''}`} type="password" value={form.password} onChange={set('password')} autoComplete="new-password" /></Field>
        {error && <div className="form-error">{error}</div>}
        <motion.button whileTap={{ scale: 0.97 }} className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy ? <span className="spinner" /> : 'Create account'}
        </motion.button>
      </form>
    </AuthShell>
  );
}
