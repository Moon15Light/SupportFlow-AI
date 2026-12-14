import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket, Inbox, Loader2, CheckCircle2, Flame, TrendingUp, Clock, Users,
  ArrowRight, RefreshCw, Activity, Plus, Sparkles, AlertTriangle,
} from 'lucide-react';
import StatsCard from '../components/StatsCard.jsx';
import TicketCard from '../components/TicketCard.jsx';
import ActivityTimeline from '../components/ActivityTimeline.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Avatar from '../components/Avatar.jsx';
import Spinner from '../components/Spinner.jsx';
import TicketsOverTimeChart from '../components/charts/TicketsOverTimeChart.jsx';
import CategoryChart from '../components/charts/CategoryChart.jsx';
import PriorityChart from '../components/charts/PriorityChart.jsx';
import SentimentChart from '../components/charts/SentimentChart.jsx';
import dashboardService from '../services/dashboard.service.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDuration } from '../utils/formatters.js';

const LIST_LIMIT = 4;

function ListCard({ title, subtitle, icon: Icon, tone, items, loading, viewAllTo, emptyText, showSentiment = true }) {
  return (
    <section className="card flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${tone}`}>
            <Icon className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <div>
            <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
            {subtitle && <p className="text-[11.5px] text-ink-muted">{subtitle}</p>}
          </div>
        </div>
        {viewAllTo && (
          <Link to={viewAllTo} className="btn-ghost btn-sm -mr-1.5 text-ink-muted">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      <div className="flex-1 p-1.5">
        {loading ? (
          <div className="space-y-1.5 p-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2 rounded-xl p-3">
                <div className="skeleton h-3.5 w-16" />
                <div className="skeleton h-3.5 w-3/4" />
                <div className="skeleton h-3 w-1/3" />
              </div>
            ))}
          </div>
        ) : items.length ? (
          items.slice(0, LIST_LIMIT).map((t) => <TicketCard key={t.id} ticket={t} showSentiment={showSentiment} />)
        ) : (
          <EmptyState icon={Inbox} title="Nothing here" description={emptyText} />
        )}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [s, c, o] = await Promise.all([
        dashboardService.stats(),
        dashboardService.charts(),
        dashboardService.overview(),
      ]);
      setStats(s.data);
      setCharts(c.data);
      setOverview(o.data);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err);
      if (silent) toast.error(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  if (error && !stats) {
    return (
      <div className="card">
        <ErrorState title="The dashboard could not be loaded" message={error.message} onRetry={() => load()} />
      </div>
    );
  }

  const s = stats || {};
  const aiAlerts = (s.aiFailedTickets || 0) + (s.unassignedTickets || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted">
            <Sparkles className="h-3.5 w-3.5 text-brand-500" />
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h2 className="page-title mt-1">
            {greeting}, {user?.name?.split(' ')[0] || 'there'}
          </h2>
          <p className="page-subtitle">
            {s.openTickets
              ? `You have ${s.openTickets} open ticket${s.openTickets === 1 ? '' : 's'}${s.highPriorityTickets ? ` and ${s.highPriorityTickets} high-priority item${s.highPriorityTickets === 1 ? '' : 's'} needing attention` : ''}.`
              : 'Nothing urgent right now — your queue is clear.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => load({ silent: true })} disabled={refreshing} className="btn-secondary">
            {refreshing ? <Spinner /> : <RefreshCw className="h-4 w-4" />}
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link to="/tickets/new" className="btn-brand">
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            New Ticket
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatsCard label="Total Tickets" value={s.totalTickets} icon={Ticket} tone="brand" loading={loading}
          hint={lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}` : undefined} />
        <StatsCard label="Open" value={s.openTickets} icon={Inbox} tone="info" loading={loading}
          hint="Awaiting first response" />
        <StatsCard label="In Progress" value={s.inProgressTickets} icon={Loader2} tone="brand" loading={loading}
          hint="Being worked on" />
        <StatsCard label="Resolved" value={s.resolvedTickets} icon={CheckCircle2} tone="success" loading={loading}
          hint={`${s.resolutionRate ?? 0}% resolution rate`} />
        <StatsCard label="High Priority" value={s.highPriorityTickets} icon={Flame} tone="danger" loading={loading}
          hint="Open, in progress or pending" />
      </div>

      {/* Alerts */}
      {!loading && aiAlerts > 0 && (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-warning-500/20 bg-warning-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-[13px] text-warning-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" />
            <span>
              {s.unassignedTickets > 0 && <><strong>{s.unassignedTickets}</strong> ticket{s.unassignedTickets === 1 ? '' : 's'} unassigned. </>}
              {s.aiFailedTickets > 0 && <><strong>{s.aiFailedTickets}</strong> ticket{s.aiFailedTickets === 1 ? '' : 's'} could not be analyzed by AI. </>}
            </span>
          </p>
          <Link to="/tickets?assignedTo=unassigned" className="btn-secondary btn-sm shrink-0 self-start sm:self-auto">
            Review queue
          </Link>
        </div>
      )}

      {/* Charts row 1 */}
      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <TicketsOverTimeChart data={charts?.ticketsOverTime || []} loading={loading} />
        <PriorityChart data={charts?.byPriority || []} loading={loading} />
      </div>

      {/* Charts row 2 */}
      <div className="grid gap-5 lg:grid-cols-3">
        <CategoryChart data={charts?.byCategory || []} loading={loading} />
        <SentimentChart data={charts?.bySentiment || []} loading={loading} />
        <div className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Performance</h3>
              <p className="mt-0.5 text-[12px] text-ink-muted">Derived from real ticket records</p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-success-50 text-success-600">
              <TrendingUp className="h-4 w-4" strokeWidth={2.2} />
            </span>
          </div>

          <dl className="mt-5 space-y-4">
            {[
              { label: 'Resolution rate', value: `${s.resolutionRate ?? 0}%`, Icon: CheckCircle2, cls: 'text-success-600' },
              { label: 'Avg. resolution time', value: formatDuration(s.avgResolutionHours), Icon: Clock, cls: 'text-info-600' },
              { label: 'Unassigned', value: s.unassignedTickets ?? 0, Icon: Users, cls: 'text-warning-600' },
            ].map(({ label, value, Icon, cls }) => (
              <div key={label} className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-[13px] text-ink-muted">
                  <Icon className={`h-4 w-4 ${cls}`} strokeWidth={2.2} /> {label}
                </dt>
                {loading ? <div className="skeleton h-4 w-12" /> : <dd className="text-[15px] font-semibold tabular-nums text-ink">{value}</dd>}
              </div>
            ))}
          </dl>

          <div className="mt-6 border-t border-line pt-4">
            <p className="section-label">Agent workload</p>
            <ul className="mt-3 space-y-3">
              {loading
                ? Array.from({ length: 3 }).map((_, i) => (
                  <li key={i} className="flex items-center gap-2.5">
                    <div className="skeleton h-7 w-7 rounded-full" />
                    <div className="skeleton h-3 w-24" />
                  </li>
                ))
                : (charts?.agentWorkload || []).slice(0, 4).map((agent) => {
                  const max = Math.max(1, ...(charts?.agentWorkload || []).map((a) => a.assigned));
                  return (
                    <li key={agent.id}>
                      <div className="flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="flex min-w-0 items-center gap-2">
                          <Avatar name={agent.name} size="xs" />
                          <span className="truncate font-medium text-ink-soft">{agent.name}</span>
                        </span>
                        <span className="shrink-0 text-[11.5px] tabular-nums text-ink-faint">
                          {agent.open} open / {agent.assigned}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500 transition-all duration-700"
                          style={{ width: `${(agent.assigned / max) * 100}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
            </ul>
          </div>
        </div>
      </div>

      {/* Lists */}
      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <ListCard
          title="Recent tickets"
          subtitle="Newest requests first"
          icon={Ticket}
          tone="bg-brand-50 text-brand-600"
          items={overview?.recentTickets || []}
          loading={loading}
          viewAllTo="/tickets"
          emptyText="No tickets have been created yet."
        />
        <ListCard
          title="High priority"
          subtitle="Urgent, unresolved tickets"
          icon={Flame}
          tone="bg-danger-50 text-danger-600"
          items={overview?.highPriorityTickets || []}
          loading={loading}
          viewAllTo="/tickets?priority=High"
          emptyText="No high-priority tickets are open. Nice work!"
          showSentiment={false}
        />
        <ListCard
          title="Recently resolved"
          subtitle="Latest wins for the team"
          icon={CheckCircle2}
          tone="bg-success-50 text-success-600"
          items={overview?.recentlyResolved || []}
          loading={loading}
          viewAllTo="/tickets?status=Resolved"
          emptyText="No resolved tickets yet."
          showSentiment={false}
        />
      </div>

      {/* Activity */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Activity className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <div>
              <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Agent activity</h3>
              <p className="text-[11.5px] text-ink-muted">Latest actions across your ticket queue</p>
            </div>
          </div>
        </div>
        <div className="py-4">
          <ActivityTimeline
            items={overview?.recentActivity || []}
            loading={loading}
            emptyText="No activity has been recorded yet."
          />
        </div>
      </section>
    </div>
  );
}
