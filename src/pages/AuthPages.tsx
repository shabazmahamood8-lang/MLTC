import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { apiRequest } from '../lib/api';
import { useAuth, type AuthUser } from '../context/AuthContext';

export function PasswordInput({
  value,
  onChange,
  placeholder,
  required = false,
  minLength,
  autoComplete,
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  className?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export function LoginPage() {
  const { loginWithToken, bootstrapStatus } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        json: { email: email.trim(), password },
      });
      loginWithToken(res.token, res.user);
      if (['super_admin', 'admin', 'accountant'].includes(res.user.role)) navigate('/admin');
      else if (res.user.role === 'mentor') navigate('/mentor');
      else navigate('/student');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Portal Sign In</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Access your student, mentor, or institute administration dashboard.
            </p>
          </div>

          {!bootstrapStatus.hasAdmin && (
            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2.5">
              <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold">First-Time Setup Required</p>
                  <p>
                    No Super Admin account exists on this database yet. Create your Super Admin login first, or register a student account.
                  </p>
                </div>
              </div>
              <Link
                to="/admin-setup"
                className="inline-flex items-center justify-center w-full py-2 px-3 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-medium whitespace-nowrap"
              >
                Setup Super Admin Account
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Password</label>
              <PasswordInput
                required
                autoComplete="current-password"
                value={password}
                onChange={setPassword}
              />
            </div>
            {error && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-900 text-white dark:bg-blue-600 hover:bg-blue-800 font-medium text-sm disabled:opacity-50"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Link to="/register" className="text-blue-900 dark:text-blue-400 hover:underline">
              Create Student Account
            </Link>
            <Link to="/forgot-password" className="hover:underline">
              Forgot Password?
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function RegisterPage() {
  const { loginWithToken } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    smsConsent: true,
  });
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ message: string; verificationPreviewUrl?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{
        message: string;
        token: string;
        user: AuthUser;
        verificationPreviewUrl?: string;
      }>('/api/auth/register', {
        method: 'POST',
        json: form,
      });
      loginWithToken(res.token, res.user);
      setResult({ message: res.message, verificationPreviewUrl: res.verificationPreviewUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Student Registration</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Email verification is mandatory before enrolling in any course.
            </p>
          </div>

          {result ? (
            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Account Created</span>
                </div>
                <p className="text-xs">{result.message}</p>
              </div>
              {result.verificationPreviewUrl && (
                <Link
                  to={result.verificationPreviewUrl}
                  className="block text-center py-2.5 px-4 rounded-lg bg-blue-900 text-white text-sm font-medium"
                >
                  Open Email Verification Link
                </Link>
              )}
              <Link
                to="/student"
                className="block text-center py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium"
              >
                Go to Student Dashboard
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Full Name</label>
                <input type="text" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Email Address</label>
                <input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Phone Number</label>
                <input type="tel" required placeholder="+8801..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Password (min 8 characters)</label>
                <PasswordInput
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(v) => setForm({ ...form, password: v })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Confirm Password</label>
                <PasswordInput
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(v) => setForm({ ...form, confirmPassword: v })}
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={form.smsConsent}
                  onChange={(e) => setForm({ ...form, smsConsent: e.target.checked })}
                  className="mt-0.5"
                />
                <span>I consent to receive automated class attendance and installment SMS notifications.</span>
              </label>
              {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-blue-900 text-white dark:bg-blue-600 hover:bg-blue-800 font-medium text-sm disabled:opacity-50"
              >
                {loading ? 'Creating Account...' : 'Register'}
              </button>
            </form>
          )}

          <p className="text-xs text-center text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
            Already registered?{' '}
            <Link to="/login" className="text-blue-900 dark:text-blue-400 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'ok' | 'err'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('err');
      setMessage('Verification token missing.');
      return;
    }
    apiRequest<{ message: string }>(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        setStatus('ok');
        setMessage(res.message);
        await refreshUser();
      })
      .catch((err) => {
        setStatus('err');
        setMessage(err.message || 'Verification failed.');
      });
  }, [token, refreshUser]);

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
          {status === 'loading' && <p className="text-sm text-slate-500">Verifying your email address...</p>}
          {status === 'ok' && (
            <>
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">Email Verified</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
              <div className="pt-2 flex justify-center gap-3">
                <Link to="/courses" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-sm font-medium">
                  Browse Courses
                </Link>
                <Link to="/student" className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">
                  Student Dashboard
                </Link>
              </div>
            </>
          )}
          {status === 'err' && (
            <>
              <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">Verification Failed</h1>
              <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
              <Link to="/login" className="inline-block text-sm text-blue-900 dark:text-blue-400 hover:underline">
                Return to Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState<{ message: string; resetPreviewUrl?: string } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; resetPreviewUrl?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        json: { email: email.trim() },
      });
      setFeedback(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Reset Password</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Enter your registered email address to receive a password reset link.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="email" required autoComplete="email" placeholder="Registered email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
            {error && <p className="text-xs text-red-600">{error}</p>}
            {feedback && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 space-y-2">
                <p>{feedback.message}</p>
                {feedback.resetPreviewUrl && (
                  <Link to={feedback.resetPreviewUrl} className="underline font-medium block">
                    Open Password Reset Link
                  </Link>
                )}
              </div>
            )}
            <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-blue-900 text-white text-sm font-medium disabled:opacity-50">
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
          <p className="text-xs text-center text-slate-500">
            <Link to="/login" className="text-blue-900 dark:text-blue-400 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        json: { token, password, confirmPassword },
      });
      setDone(true);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-5">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Choose New Password</h1>
          {!token ? (
            <div className="space-y-3 text-sm">
              <p className="text-red-600 dark:text-red-400">Password reset token is missing or invalid.</p>
              <Link to="/forgot-password" className="inline-block px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">
                Request New Reset Link
              </Link>
            </div>
          ) : done ? (
            <p className="text-sm text-emerald-600">Password reset complete. Redirecting to sign in...</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">New Password (min 8 chars)</label>
                <PasswordInput
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="New password"
                  value={password}
                  onChange={setPassword}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Confirm New Password</label>
                <PasswordInput
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                />
              </div>
              {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-blue-900 text-white text-sm font-medium disabled:opacity-50">
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

export function AdminSetupPage() {
  const { bootstrapStatus, loginWithToken, refreshBootstrap } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    passcode: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/bootstrap-admin', {
        method: 'POST',
        json: form,
      });
      loginWithToken(res.token, res.user);
      await refreshBootstrap();
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Initial Super Admin Setup</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              One-time setup to create the primary Super Administrator account. This route locks permanently once claimed.
            </p>
          </div>
          {bootstrapStatus.hasAdmin ? (
            <div className="text-sm space-y-3">
              <p className="text-slate-600 dark:text-slate-300">Super Admin is already configured.</p>
              <Link to="/login" className="inline-block px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">
                Proceed to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="email" required autoComplete="email" placeholder="Admin Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="tel" required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <PasswordInput
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Password (min 8 chars)"
                value={form.password}
                onChange={(v) => setForm({ ...form, password: v })}
              />
              <PasswordInput
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Confirm Password"
                value={form.confirmPassword}
                onChange={(v) => setForm({ ...form, confirmPassword: v })}
              />
              {bootstrapStatus.requiresPasscode && (
                <PasswordInput
                  required
                  placeholder="Bootstrap Passcode (ADMIN_BOOTSTRAP_PASSCODE)"
                  value={form.passcode}
                  onChange={(v) => setForm({ ...form, passcode: v })}
                />
              )}
              {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-blue-900 text-white text-sm font-medium disabled:opacity-50">
                {loading ? 'Creating Super Admin...' : 'Claim Super Admin Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
