import { useState } from 'react';
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, AlertCircle, Sparkles } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout.jsx';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const DEMO_ACCOUNTS = import.meta.env.DEV
  ? [
      { label: 'Admin', email: 'admin@supportflow.ai', password: 'Admin@123', tone: 'bg-brand-50 text-brand-700 ring-brand-100' },
      { label: 'Agent', email: 'agent@supportflow.ai', password: 'Agent@123', tone: 'bg-success-50 text-success-700 ring-success-100' },
    ]
  : [];

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const from = location.state?.from?.pathname || '/dashboard';

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (!form.password) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setFormError('');
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(from, { replace: true });
    } catch (error) {
      setFormError(error.message || 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (account) => {
    setForm({ email: account.email, password: account.password });
    setErrors({});
    setFormError('');
  };

  return (
    <AuthLayout
      title="Sign in to your workspace"
      subtitle="Welcome back — let's get through the queue together."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-danger-50 px-3.5 py-3 text-[13px] text-danger-700 ring-1 ring-inset ring-danger-500/20 animate-fade-in"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span>{formError}</span>
          </div>
        )}

        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={setField('email')}
            placeholder="you@company.com"
            className={`input ${errors.email ? 'input-error' : ''}`}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label">Password</label>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={form.password}
              onChange={setField('password')}
              placeholder="••••••••"
              className={`input pr-10 ${errors.password ? 'input-error' : ''}`}
              aria-invalid={Boolean(errors.password)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-slate-100 hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>

        <button type="submit" disabled={submitting} className="btn-brand mt-1 h-11 w-full text-[14px]">
          {submitting ? <Spinner /> : <LogIn className="h-4 w-4" strokeWidth={2.3} />}
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      {import.meta.env.DEV && (
        <div className="mt-7">
          <div className="relative">
            <div className="absolute inset-0 flex items-center" aria-hidden>
              <div className="w-full border-t border-line" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-canvas px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                Local demo accounts
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc)}
                className="group rounded-xl border border-line bg-white px-3 py-2.5 text-left transition-all hover:border-brand-300 hover:shadow-card"
                title={`Fill ${acc.label} credentials`}
              >
                <span className={`chip text-[11px] ${acc.tone}`}>{acc.label}</span>
                <p className="mt-1.5 truncate text-[11.5px] font-medium text-ink-soft group-hover:text-ink">{acc.email}</p>
                <p className="text-[11px] text-ink-faint">{acc.password}</p>
              </button>
            ))}
          </div>
          <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-faint">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0" />
            Seeded for local development only — click a card to autofill, then sign in.
          </p>
        </div>
      )}
    </AuthLayout>
  );
}
