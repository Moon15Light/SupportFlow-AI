import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles, CheckCircle2, AlertTriangle, Server, ShieldCheck, Database, KeyRound,
  Cpu, Bell, ExternalLink, RefreshCw, Users, SlidersHorizontal,
} from 'lucide-react';
import aiService from '../services/ai.service.js';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import cn from '../utils/cn.js';

function Toggle({ checked, onChange, label, description, disabled }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[13.5px] font-medium text-ink">{label}</p>
        {description && <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-40',
          checked ? 'bg-brand-600' : 'bg-slate-200',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  );
}

const PREFS_KEY = 'supportflow_prefs';

export default function Settings() {
  const { user, isAdmin } = useAuth();
  const [aiStatus, setAiStatus] = useState(null);
  const [checking, setChecking] = useState(true);
  const [prefs, setPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(PREFS_KEY)) || {};
    } catch {
      return {};
    }
  });

  const loadStatus = async () => {
    setChecking(true);
    try {
      const res = await aiService.status();
      setAiStatus(res.data);
    } catch {
      setAiStatus({ configured: false, model: null });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => { loadStatus(); }, []);

  const setPref = (key, value) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* AI configuration */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-sm shadow-brand-600/25">
              <Sparkles className="h-[17px] w-[17px]" strokeWidth={2.3} />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">AI engine</h2>
              <p className="text-[12.5px] text-ink-muted">Google Gemini · configured on the server</p>
            </div>
          </div>
          <button type="button" onClick={loadStatus} disabled={checking} className="btn-secondary btn-sm">
            {checking ? <Spinner className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Recheck
          </button>
        </div>

        <div className="p-5">
          {checking ? (
            <div className="skeleton h-20 w-full rounded-xl" />
          ) : aiStatus?.configured ? (
            <div className="flex items-start gap-3 rounded-xl bg-success-50 p-4 ring-1 ring-inset ring-success-500/20">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-600" />
              <div>
                <p className="text-[13.5px] font-semibold text-success-800">Gemini is connected</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-success-700/90">
                  Ticket classification and reply suggestions are active. Model:{' '}
                  <span className="font-mono font-medium">{aiStatus.model}</span>
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl bg-warning-50 p-4 ring-1 ring-inset ring-warning-500/20">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning-600" />
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-warning-800">AI features are not configured</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-warning-700/90">
                  Add your Gemini API key to <code className="rounded bg-warning-100 px-1 py-0.5 font-mono text-[11.5px]">server/.env</code> as{' '}
                  <code className="rounded bg-warning-100 px-1 py-0.5 font-mono text-[11.5px]">GEMINI_API_KEY</code>, restart the server,
                  then recheck. Tickets still work — they are saved with safe defaults and flagged as &ldquo;AI pending&rdquo;.
                </p>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-warning-800 underline underline-offset-2 hover:text-warning-900"
                >
                  Get a Gemini API key <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}

          <dl className="mt-4 grid gap-px overflow-hidden rounded-xl bg-line sm:grid-cols-3">
            {[
              { Icon: Cpu, label: 'Model', value: aiStatus?.model || '—' },
              { Icon: KeyRound, label: 'API key location', value: 'server/.env' },
              { Icon: ShieldCheck, label: 'Auto-send replies', value: 'Disabled' },
            ].map(({ Icon, label, value }) => (
              <div key={label} className="bg-white p-3.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-faint">
                  <Icon className="h-3 w-3" /> {label}
                </dt>
                <dd className="mt-1 truncate font-mono text-[12.5px] font-medium text-ink-soft">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Workflow */}
      <section className="card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-info-50 text-info-600">
            <SlidersHorizontal className="h-[17px] w-[17px]" strokeWidth={2.2} />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">Workflow preferences</h2>
            <p className="text-[12.5px] text-ink-muted">Stored locally in this browser</p>
          </div>
        </div>
        <div className="divide-y divide-line px-5 py-1">
          <Toggle
            label="Require human approval for AI replies"
            description="Locked on. AI suggestions are drafts — an agent must approve them before they are recorded."
            checked
            disabled
            onChange={() => {}}
          />
          <Toggle
            label="Desktop notifications for high-priority tickets"
            description="Show a browser notification when a new high-priority ticket is created."
            checked={Boolean(prefs.desktopAlerts)}
            onChange={(v) => setPref('desktopAlerts', v)}
          />
          <Toggle
            label="Compact ticket rows"
            description="Show denser rows in ticket tables on large screens."
            checked={Boolean(prefs.compactRows)}
            onChange={(v) => setPref('compactRows', v)}
          />
        </div>
      </section>

      {/* Workspace */}
      <section className="card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <Server className="h-[17px] w-[17px]" strokeWidth={2.2} />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">Workspace</h2>
            <p className="text-[12.5px] text-ink-muted">Your account and access level</p>
          </div>
        </div>
        <dl className="divide-y divide-line px-5">
          {[
            { Icon: Users, label: 'Signed in as', value: `${user?.name} · ${user?.email}` },
            { Icon: ShieldCheck, label: 'Role', value: user?.role === 'ADMIN' ? 'Administrator — full access' : 'Support Agent' },
            { Icon: Database, label: 'Data source', value: 'MongoDB Atlas via Prisma ORM' },
          ].map(({ Icon, label, value }) => (
            <div key={label} className="flex items-center justify-between gap-4 py-3.5">
              <dt className="flex items-center gap-2 text-[13px] text-ink-muted">
                <Icon className="h-4 w-4 text-ink-faint" /> {label}
              </dt>
              <dd className="truncate text-right text-[13px] font-medium text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2 border-t border-line bg-slate-50/60 px-5 py-4">
          {isAdmin && (
            <Link to="/agents" className="btn-secondary btn-sm"><Users className="h-3.5 w-3.5" /> Manage team</Link>
          )}
          <Link to="/profile" className="btn-secondary btn-sm"><ShieldCheck className="h-3.5 w-3.5" /> Profile &amp; security</Link>
        </div>
      </section>

      <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-white px-4 py-3.5">
        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" />
        <p className="text-[12px] leading-relaxed text-ink-muted">
          SupportFlow AI never sends email or messages to customers automatically. Approving an AI reply only records it in
          the ticket conversation; delivering it is handled by your own support channels.
        </p>
      </div>
    </div>
  );
}
