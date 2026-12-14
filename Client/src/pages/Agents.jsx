import { useCallback, useEffect, useState } from 'react';
import {
  UserPlus, Search, Shield, ShieldCheck, Trash2, Pencil, Loader2, AlertTriangle, Users, Mail, X,
} from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import Modal from '../components/Modal.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Spinner from '../components/Spinner.jsx';
import SearchBar from '../components/SearchBar.jsx';
import agentService from '../services/agent.service.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/formatters.js';
import { Navigate } from 'react-router-dom';
import cn from '../utils/cn.js';

const EMPTY_FORM = { name: '', email: '', password: '', role: 'AGENT' };

export default function Agents() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();

  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', role: 'AGENT' });
  const [editSaving, setEditSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await agentService.list();
      setAgents(res.data.agents);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  const filtered = agents.filter((a) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
  });

  /* ── Create ── */
  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormError('');
    setCreateOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (form.password.length < 8) next.password = 'At least 8 characters';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) next.password = 'Must contain a letter and a number';
    setFormErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    setFormError('');
    try {
      await agentService.create({
        name: form.name.trim(), email: form.email.trim(), password: form.password, role: form.role,
      });
      toast.success(`${form.name.trim()} was added to the team`);
      setCreateOpen(false);
      await load();
    } catch (err) {
      setFormError(err.message || 'Could not create the account');
    } finally {
      setSaving(false);
    }
  };

  /* ── Edit ── */
  const openEdit = (agent) => {
    setEditTarget(agent);
    setEditForm({ name: agent.name, role: agent.role });
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setEditSaving(true);
    try {
      await agentService.update(editTarget.id, editForm);
      toast.success('Team member updated');
      setEditTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setEditSaving(false);
    }
  };

  /* ── Delete ── */
  const handleDelete = async () => {
    setDeleting(true);
    try {
      await agentService.remove(deleteTarget.id);
      toast.success(`${deleteTarget.name} was removed`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Users className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-ink">{agents.length} team member{agents.length === 1 ? '' : 's'}</p>
            <p className="text-[12.5px] text-ink-muted">{agents.filter((a) => a.role === 'ADMIN').length} admin · {agents.filter((a) => a.role === 'AGENT').length} agents</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SearchBar value={query} onChange={setQuery} placeholder="Search team…" className="w-full sm:w-56" />
          <button type="button" onClick={openCreate} className="btn-brand h-10 shrink-0">
            <UserPlus className="h-4 w-4" strokeWidth={2.3} />
            <span className="hidden sm:inline">Add member</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="card"><ErrorState title="Team could not be loaded" message={error.message} onRetry={load} /></div>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="card h-48 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={Users} title="No team members found" description="Try a different search term." />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((agent) => {
            const isSelf = agent.id === user.id;
            const { assigned = 0, open = 0, resolved = 0 } = agent.workload || {};
            const load = assigned ? Math.round((open / assigned) * 100) : 0;
            return (
              <article key={agent.id} className="card card-hover flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={agent.name} size="lg" />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 truncate text-[14px] font-semibold text-ink">
                        {agent.name}
                        {isSelf && <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">You</span>}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-ink-muted">
                        <Mail className="h-3 w-3 shrink-0" /> {agent.email}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'chip shrink-0 text-[11px]',
                      agent.role === 'ADMIN'
                        ? 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-500/20'
                        : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-300/60',
                    )}
                  >
                    {agent.role === 'ADMIN' ? <ShieldCheck className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                    {agent.role === 'ADMIN' ? 'Admin' : 'Agent'}
                  </span>
                </div>

                <dl className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-line">
                  {[['Assigned', assigned], ['Open', open], ['Resolved', resolved]].map(([label, value]) => (
                    <div key={label} className="text-center">
                      <dd className="text-[17px] font-semibold tabular-nums leading-none text-ink">{value}</dd>
                      <dt className="mt-1 text-[10.5px] font-medium uppercase tracking-wide text-ink-faint">{label}</dt>
                    </div>
                  ))}
                </dl>

                <div className="mt-3.5">
                  <div className="flex items-center justify-between text-[11.5px] text-ink-muted">
                    <span>Open workload</span>
                    <span className="tabular-nums">{load}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={cn('h-full rounded-full transition-all duration-700', load > 70 ? 'bg-danger-500' : load > 40 ? 'bg-warning-500' : 'bg-success-500')}
                      style={{ width: `${load}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5">
                  <span className="text-[11.5px] text-ink-faint">Joined {formatDate(agent.createdAt)}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => openEdit(agent)} className="btn-icon h-8 w-8" aria-label={`Edit ${agent.name}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(agent)}
                      disabled={isSelf}
                      className="btn-icon h-8 w-8 hover:bg-danger-50 hover:text-danger-600 disabled:opacity-30"
                      aria-label={`Remove ${agent.name}`}
                      title={isSelf ? 'You cannot remove your own account' : 'Remove team member'}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create modal */}
      <Modal
        open={createOpen}
        onClose={() => !saving && setCreateOpen(false)}
        title="Add a team member"
        description="They can sign in immediately with these credentials."
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} disabled={saving} className="btn-secondary">Cancel</button>
            <button type="submit" form="create-agent-form" disabled={saving} className="btn-brand">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
              {saving ? 'Creating…' : 'Create account'}
            </button>
          </>
        }
      >
        <form id="create-agent-form" onSubmit={handleCreate} noValidate className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2.5 rounded-xl bg-danger-50 px-3.5 py-3 text-[13px] text-danger-700 ring-1 ring-inset ring-danger-500/20">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{formError}</span>
            </div>
          )}
          <div>
            <label className="label" htmlFor="agent-name">Full name</label>
            <input id="agent-name" className={`input ${formErrors.name ? 'input-error' : ''}`} value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Rohan Iyer" />
            {formErrors.name && <p className="field-error">{formErrors.name}</p>}
          </div>
          <div>
            <label className="label" htmlFor="agent-email">Work email</label>
            <input id="agent-email" type="email" className={`input ${formErrors.email ? 'input-error' : ''}`} value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="rohan@company.com" />
            {formErrors.email && <p className="field-error">{formErrors.email}</p>}
          </div>
          <div>
            <label className="label" htmlFor="agent-password">Temporary password</label>
            <input id="agent-password" type="text" className={`input font-mono text-[13px] ${formErrors.password ? 'input-error' : ''}`} value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 chars, letters + numbers" />
            {formErrors.password && <p className="field-error">{formErrors.password}</p>}
            <p className="mt-1.5 text-[11.5px] text-ink-faint">Share this securely; they can change it from their profile.</p>
          </div>
          <div>
            <span className="label">Role</span>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { value: 'AGENT', title: 'Agent', text: 'Work on assigned tickets' },
                { value: 'ADMIN', title: 'Admin', text: 'Full access + team management' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, role: opt.value })}
                  className={cn(
                    'rounded-xl border p-3 text-left transition-all',
                    form.role === opt.value ? 'border-brand-400 bg-brand-50/60 ring-2 ring-brand-500/15' : 'border-line hover:bg-slate-50',
                  )}
                >
                  <p className="text-[13px] font-semibold text-ink">{opt.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-ink-muted">{opt.text}</p>
                </button>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      {/* Edit modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => !editSaving && setEditTarget(null)}
        title={`Edit ${editTarget?.name || 'team member'}`}
        footer={
          <>
            <button type="button" onClick={() => setEditTarget(null)} disabled={editSaving} className="btn-secondary">Cancel</button>
            <button type="submit" form="edit-agent-form" disabled={editSaving} className="btn-brand">
              {editSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
              Save changes
            </button>
          </>
        }
      >
        <form id="edit-agent-form" onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="label" htmlFor="edit-name">Full name</label>
            <input id="edit-name" className="input" value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="edit-role">Role</label>
            <select
              id="edit-role"
              className="input"
              value={editForm.role}
              disabled={editTarget?.id === user.id}
              onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
            >
              <option value="AGENT">Agent</option>
              <option value="ADMIN">Admin</option>
            </select>
            {editTarget?.id === user.id && (
              <p className="mt-1.5 text-[11.5px] text-ink-faint">You cannot change your own role.</p>
            )}
          </div>
        </form>
      </Modal>

      {/* Delete modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Remove team member?"
        description="Their assigned tickets will be unassigned."
        footer={
          <>
            <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleting} className="btn-secondary">Cancel</button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="btn-danger">
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {deleting ? 'Removing…' : 'Remove member'}
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-xl bg-danger-50 p-4 ring-1 ring-inset ring-danger-500/20">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger-600" />
          <div className="text-[13px] leading-relaxed text-danger-800">
            <p className="font-semibold">{deleteTarget?.name}</p>
            <p className="mt-0.5 text-danger-700/90">
              {deleteTarget?.email} will lose access immediately. Their {deleteTarget?.workload?.assigned || 0} assigned ticket(s) will become unassigned.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
