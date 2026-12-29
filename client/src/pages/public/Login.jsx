// Login page - lets a user sign in with email and password.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiMessage } from '../../hooks/useApi.js';
import { ROLES } from '../../utils/constants.js';

// Where to send the user after login, based on their role.
const ROLE_HOME = {
  [ROLES.PATIENT]: '/patient/dashboard',
  [ROLES.DOCTOR]: '/doctor/dashboard',
  [ROLES.ADMIN]: '/admin/dashboard',
  [ROLES.SUPERADMIN]: '/admin/dashboard',
};

// Sample accounts created by `npm run seed` (server/seed.js).
const DEMO_ACCOUNTS = [
  { label: 'Patient', email: 'patient1@carebridge.com', password: 'Patient@123' },
  { label: 'Approved Doctor', email: 'doctor1@carebridge.com', password: 'Doctor@123' },
  { label: 'Pending Doctor', email: 'pending1@carebridge.com', password: 'Doctor@123' },
  { label: 'Super Admin', email: 'superadmin@carebridge.com', password: 'SuperAdmin@123' },
  { label: 'Admin 1', email: 'admin1@carebridge.com', password: 'Admin@123' },
  { label: 'Admin 2', email: 'admin2@carebridge.com', password: 'Admin@123' },
];

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // Simple check before calling the API.
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setBusy(true);
    try {
      const result = await login({ email: email.trim(), password: password });
      const user = result.user;

      showToast('Signed in successfully', 'success');

      let redirectTo = ROLE_HOME[user && user.role];
      if (location.state && location.state.from && location.state.from.pathname) {
        redirectTo = location.state.from.pathname;
      }
      if (!redirectTo) {
        redirectTo = '/';
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = apiMessage(err);
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  }

  function fillDemoAccount(account) {
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  }

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Sign in to CareBridge
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Access your appointments, health records, or clinic schedule.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm">
            <span className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email address
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient1@carebridge.com"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090d16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block text-sm">
            <span className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Password
            </span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090d16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold text-sm disabled:opacity-50 transition-colors"
          >
            {busy ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Demo accounts (seeded data - click to fill)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => fillDemoAccount(account)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left"
              >
                <span className="block font-semibold">{account.label}</span>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                  {account.email}
                </span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
            Passwords: <code className="font-mono">SuperAdmin@123</code> (super admin),{' '}
            <code className="font-mono">Admin@123</code> (admins),{' '}
            <code className="font-mono">Doctor@123</code> / <code className="font-mono">Patient@123</code>.
          </p>
        </div>

        <div className="text-center text-xs text-slate-500 dark:text-slate-400">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
            Admin / Super Admin Portal Login
          </Link>
        </div>

        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
