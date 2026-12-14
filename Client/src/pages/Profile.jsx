import { useState } from 'react';
import { User2, Mail, ShieldCheck, KeyRound, Save, Eye, EyeOff, AlertCircle, CheckCircle2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar.jsx';
import Spinner from '../components/Spinner.jsx';
import authService from '../services/auth.service.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/formatters.js';

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdErrors, setPwdErrors] = useState({});
  const [pwdError, setPwdError] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  const handleProfile = async (e) => {
    e.preventDefault();
    const next = {};
    if (profile.name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    if (!/^\S+@\S+\.\S+$/.test(profile.email.trim())) next.email = 'Enter a valid email address';
    setProfileErrors(next);
    if (Object.keys(next).length) return;

    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({ name: profile.name.trim(), email: profile.email.trim() });
      updateUser(res.data.user);
      toast.success('Profile updated');
    } catch (error) {
      if (error.details?.length) setProfileErrors(Object.fromEntries(error.details.map((d) => [d.field, d.message])));
      toast.error(error.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    const next = {};
    if (!pwd.currentPassword) next.currentPassword = 'Current password is required';
    if (pwd.newPassword.length < 8) next.newPassword = 'At least 8 characters';
    else if (!/[A-Za-z]/.test(pwd.newPassword) || !/\d/.test(pwd.newPassword)) next.newPassword = 'Must contain a letter and a number';
    if (pwd.newPassword !== pwd.confirmPassword) next.confirmPassword = 'Passwords do not match';
    setPwdErrors(next);
    if (Object.keys(next).length) return;

    setSavingPwd(true);
    setPwdError('');
    try {
      await authService.changePassword({ currentPassword: pwd.currentPassword, newPassword: pwd.newPassword });
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully');
    } catch (error) {
      setPwdError(error.message || 'Could not change password');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Identity card */}
      <section className="card overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-brand-600 via-brand-500 to-violet-500" />
        <div className="px-5 pb-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <span className="-mt-9 rounded-2xl bg-white p-1 shadow-card">
                <Avatar name={user?.name || ''} size="lg" className="h-16 w-16 text-lg" />
              </span>
              <div className="min-w-0 pb-1">
                <h2 className="truncate text-[18px] font-semibold tracking-[-0.02em] text-ink">{user?.name}</h2>
                <p className="truncate text-[13px] text-ink-muted">{user?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 pb-0.5">
              <span className="chip bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-500/20">
                <ShieldCheck className="h-3.5 w-3.5" />
                {user?.role === 'ADMIN' ? 'Administrator' : 'Support Agent'}
              </span>
              <button type="button" onClick={handleLogout} className="btn-secondary btn-sm text-danger-600 hover:bg-danger-50">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>
          </div>

          <dl className="mt-5 grid gap-px overflow-hidden rounded-xl bg-line sm:grid-cols-3">
            {[
              { label: 'Member since', value: formatDate(user?.createdAt) },
              { label: 'Last updated', value: formatDate(user?.updatedAt) },
              { label: 'Access level', value: user?.role === 'ADMIN' ? 'Full workspace' : 'Assigned tickets' },
            ].map((item) => (
              <div key={item.label} className="bg-white p-3.5">
                <dt className="text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-faint">{item.label}</dt>
                <dd className="mt-1 text-[13px] font-medium text-ink-soft">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Profile form */}
        <form onSubmit={handleProfile} className="card p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <User2 className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <div>
              <h3 className="text-[14px] font-semibold text-ink">Personal information</h3>
              <p className="text-[12px] text-ink-muted">Update how your name appears to the team</p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="profile-name" className="label">Full name</label>
              <input
                id="profile-name"
                className={`input ${profileErrors.name ? 'input-error' : ''}`}
                value={profile.name}
                onChange={(e) => { setProfile({ ...profile, name: e.target.value }); setProfileErrors((p) => ({ ...p, name: undefined })); }}
              />
              {profileErrors.name && <p className="field-error">{profileErrors.name}</p>}
            </div>
            <div>
              <label htmlFor="profile-email" className="label">Email address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  id="profile-email"
                  type="email"
                  className={`input pl-9 ${profileErrors.email ? 'input-error' : ''}`}
                  value={profile.email}
                  onChange={(e) => { setProfile({ ...profile, email: e.target.value }); setProfileErrors((p) => ({ ...p, email: undefined })); }}
                />
              </div>
              {profileErrors.email && <p className="field-error">{profileErrors.email}</p>}
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button type="submit" disabled={savingProfile} className="btn-brand">
              {savingProfile ? <Spinner /> : <Save className="h-4 w-4" />}
              {savingProfile ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>

        {/* Password form */}
        <form onSubmit={handlePassword} className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-warning-50 text-warning-600">
                <KeyRound className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <div>
                <h3 className="text-[14px] font-semibold text-ink">Change password</h3>
                <p className="text-[12px] text-ink-muted">Use at least 8 characters with a number</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="btn-icon"
              aria-label={showPwd ? 'Hide passwords' : 'Show passwords'}
            >
              {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {pwdError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-danger-50 px-3.5 py-2.5 text-[12.5px] text-danger-700 ring-1 ring-inset ring-danger-500/20">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {pwdError}
            </div>
          )}

          <div className="mt-5 space-y-4">
            {[
              { key: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
              { key: 'newPassword', label: 'New password', autoComplete: 'new-password' },
              { key: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password' },
            ].map((field) => (
              <div key={field.key}>
                <label htmlFor={field.key} className="label">{field.label}</label>
                <input
                  id={field.key}
                  type={showPwd ? 'text' : 'password'}
                  autoComplete={field.autoComplete}
                  className={`input ${pwdErrors[field.key] ? 'input-error' : ''}`}
                  value={pwd[field.key]}
                  onChange={(e) => { setPwd({ ...pwd, [field.key]: e.target.value }); setPwdErrors((p) => ({ ...p, [field.key]: undefined })); setPwdError(''); }}
                />
                {pwdErrors[field.key] && <p className="field-error">{pwdErrors[field.key]}</p>}
              </div>
            ))}
          </div>

          <div className="mt-5 flex justify-end">
            <button type="submit" disabled={savingPwd} className="btn-primary">
              {savingPwd ? <Spinner /> : <CheckCircle2 className="h-4 w-4" />}
              {savingPwd ? 'Updating…' : 'Update password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
