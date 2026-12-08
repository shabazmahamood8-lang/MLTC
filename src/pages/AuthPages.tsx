import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { apiRequest } from '../lib/api';
import { useAuth, type AuthUser } from '../context/AuthContext';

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
        json: { email, password },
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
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

          {!bootstrapStatus.hasAdmin && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
              <Link to="/admin-setup" className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline">
                First-time setup? Claim Super Admin Account
              </Link>
            </div>
          )}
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
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Phone Number</label>
                <input type="tel" required placeholder="+8801..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Password (min 8 characters)</label>
                <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Confirm Password</label>
                <input type="password" required minLength={8} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest<{ message: string; resetPreviewUrl?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        json: { email },
      });
      setFeedback(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-5">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Reset Password</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="email" required placeholder="Registered email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
            {error && <p className="text-xs text-red-600">{error}</p>}
            {feedback && (
              <div className="text-xs text-emerald-700 dark:text-emerald-300 space-y-2">
                <p>{feedback.message}</p>
                {feedback.resetPreviewUrl && (
                  <Link to={feedback.resetPreviewUrl} className="underline font-medium block">
                    Open Password Reset Link
                  </Link>
                )}
              </div>
            )}
            <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-900 text-white text-sm font-medium">
              Send Reset Link
            </button>
          </form>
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        json: { token, password, confirmPassword },
      });
      setDone(true);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-5">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Choose New Password</h1>
          {done ? (
            <p className="text-sm text-emerald-600">Password reset complete. Redirecting to sign in...</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="password" required minLength={8} placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="password" required minLength={8} placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-900 text-white text-sm font-medium">
                Update Password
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
              <input type="email" required placeholder="Admin Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="tel" required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="password" required minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="password" required minLength={8} placeholder="Confirm Password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              {bootstrapStatus.requiresPasscode && (
                <input type="password" required placeholder="Bootstrap Passcode (ADMIN_BOOTSTRAP_PASSCODE)" value={form.passcode} onChange={(e) => setForm({ ...form, passcode: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              )}
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-blue-900 text-white text-sm font-medium">
                {loading ? 'Creating Super Admin...' : 'Claim Super Admin Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
