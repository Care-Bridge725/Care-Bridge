// Dedicated Admin & Super Admin sign-in portal
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiMessage } from '../../hooks/useApi.js';
import { ROLES } from '../../utils/constants.js';

const PORTAL_ACCOUNTS = [
  {
    type: 'superadmin',
    label: 'Super Admin',
    email: 'superadmin@carebridge.com',
    password: 'SuperAdmin@123',
    description: 'Full platform access. Can block/unblock both admins and users, verify doctors, and manage specializations.',
  },
  {
    type: 'admin',
    label: 'Admin 1',
    email: 'admin1@carebridge.com',
    password: 'Admin@123',
    description: 'Standard admin access for manual doctor and license verification and user management.',
  },
  {
    type: 'admin',
    label: 'Admin 2',
    email: 'admin2@carebridge.com',
    password: 'Admin@123',
    description: 'Second admin account to demonstrate multi-admin verification workflows.',
  },
];

export default function AdminLogin() {
  const { user, isAuthenticated, loginAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [selectedType, setSelectedType] = useState('admin');
  const [email, setEmail] = useState('admin1@carebridge.com');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAuthenticated && [ROLES.ADMIN, ROLES.SUPERADMIN].includes(user?.role)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSelectType = (type) => {
    setSelectedType(type);
    setError('');
    if (type === ROLES.SUPERADMIN) {
      setEmail('superadmin@carebridge.com');
      setPassword('SuperAdmin@123');
    } else {
      setEmail('admin1@carebridge.com');
      setPassword('Admin@123');
    }
  };

  const handleFill = (account) => {
    setSelectedType(account.type);
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setBusy(true);
    try {
      const result = await loginAdmin({ email: email.trim(), password });
      const signedInUser = result.user;

      showToast(
        `Signed in as ${signedInUser?.role === ROLES.SUPERADMIN ? 'Super Admin' : 'Admin'}`,
        'success'
      );
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      const msg = apiMessage(err);
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto py-8">
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
            <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
            Restricted Portal
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Admin &amp; Super Admin Login
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Sign in to manually verify doctor credentials and licenses, manage users, and oversee CareBridge.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { value: 'admin', label: 'Admin', icon: 'verified_user' },
            { value: ROLES.SUPERADMIN, label: 'Super Admin', icon: 'shield_person' },
          ].map((tab) => {
            const active = selectedType === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleSelectType(tab.value)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-semibold transition-all ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                {tab.label}
              </button>
            );
          })}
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
              Admin Email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin1@carebridge.com"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090d16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block text-sm">
            <span className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090d16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold text-sm disabled:opacity-50 transition-colors"
          >
            {busy ? 'Signing in...' : 'Sign In to Admin Panel'}
          </button>
        </form>

        <div className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Sample seeded credentials (click to autofill)
          </p>
          <div className="space-y-2">
            {PORTAL_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => handleFill(account)}
                className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 px-3.5 py-2.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {account.label}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                    {account.email}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {account.description}
                </p>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Passwords: <code className="font-mono">SuperAdmin@123</code> (super admin) and{' '}
            <code className="font-mono">Admin@123</code> (both admins).
          </p>
        </div>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Not an admin?{' '}
          <Link to="/login" className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
            Back to Patient / Doctor Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
