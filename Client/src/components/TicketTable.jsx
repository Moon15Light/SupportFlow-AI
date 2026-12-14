import { Link } from 'react-router-dom';
import { ArrowUpDown, ChevronUp, ChevronDown, Sparkles, AlertTriangle } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import PriorityBadge from './PriorityBadge.jsx';
import SentimentBadge from './SentimentBadge.jsx';
import CategoryBadge from './CategoryBadge.jsx';
import Avatar from './Avatar.jsx';
import EmptyState from './EmptyState.jsx';
import cn from '../utils/cn.js';
import { timeAgo, truncate } from '../utils/formatters.js';

const SORTABLE = [
  { key: 'subject', label: 'Ticket' },
  { key: 'priority', label: 'Priority' },
  { key: 'status', label: 'Status' },
  { key: 'createdAt', label: 'Created' },
];

function TableSkeleton({ rows = 6 }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <div className="skeleton h-9 w-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-2/5" />
            <div className="skeleton h-3 w-1/4" />
          </div>
          <div className="skeleton hidden h-6 w-20 rounded-full sm:block" />
          <div className="skeleton hidden h-6 w-20 rounded-full md:block" />
          <div className="skeleton h-6 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function SortHeader({ column, sortBy, order, onSort }) {
  if (!onSort) return <span>{column.label}</span>;
  const active = sortBy === column.key;
  return (
    <button
      type="button"
      onClick={() => onSort(column.key)}
      className={cn(
        'inline-flex items-center gap-1 transition-colors hover:text-ink',
        active ? 'text-ink' : 'text-ink-faint',
      )}
    >
      {column.label}
      {active ? (
        order === 'asc' ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />
      ) : (
        <ArrowUpDown className="h-3 w-3 opacity-50" />
      )}
    </button>
  );
}

export default function TicketTable({ tickets = [], loading, sortBy, order, onSort }) {
  if (loading) {
    return (
      <div className="card overflow-hidden">
        <div className="h-11 border-b border-line bg-slate-50/70" />
        <TableSkeleton />
      </div>
    );
  }

  if (!tickets.length) {
    return (
      <div className="card overflow-hidden">
        <EmptyState
          title="No tickets match these filters"
          description="Try clearing the search or filters, or create a new ticket to get started."
        />
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[860px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-slate-50/70 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
              <th className="px-5 py-3">
                <SortHeader column={SORTABLE[0]} sortBy={sortBy} order={order} onSort={onSort} />
              </th>
              <th className="px-3 py-3">Category</th>
              <th className="px-3 py-3">
                <SortHeader column={SORTABLE[1]} sortBy={sortBy} order={order} onSort={onSort} />
              </th>
              <th className="px-3 py-3">Sentiment</th>
              <th className="px-3 py-3">
                <SortHeader column={SORTABLE[2]} sortBy={sortBy} order={order} onSort={onSort} />
              </th>
              <th className="px-3 py-3">Assignee</th>
              <th className="px-5 py-3 text-right">
                <SortHeader column={SORTABLE[3]} sortBy={sortBy} order={order} onSort={onSort} />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {tickets.map((t) => (
              <tr key={t.id} className="group relative transition-colors hover:bg-slate-50/80">
                <td className="max-w-[340px] px-5 py-3.5">
                  <Link to={`/tickets/${t.id}`} className="block min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-ink-faint">{t.ticketId}</span>
                      {t.aiAnalysisStatus === 'FAILED' && (
                        <span title="AI analysis failed — using default values" className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-warning-600">
                          <AlertTriangle className="h-3 w-3" /> AI pending
                        </span>
                      )}
                      {t.aiAnalysisStatus === 'COMPLETED' && !t.priorityOverridden && (
                        <span title="Classified by Gemini AI" className="text-brand-500">
                          <Sparkles className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[13.5px] font-medium text-ink group-hover:text-brand-700">
                      {t.subject}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-faint">
                      {t.customerName} · {t.customerEmail}
                    </p>
                  </Link>
                </td>
                <td className="px-3 py-3.5"><CategoryBadge category={t.category} size="sm" /></td>
                <td className="px-3 py-3.5"><PriorityBadge priority={t.priority} size="sm" overridden={t.priorityOverridden} /></td>
                <td className="px-3 py-3.5"><SentimentBadge sentiment={t.sentiment} size="sm" /></td>
                <td className="px-3 py-3.5"><StatusBadge status={t.status} size="sm" /></td>
                <td className="px-3 py-3.5">
                  {t.assignedTo ? (
                    <span className="flex items-center gap-2">
                      <Avatar name={t.assignedTo.name} size="xs" />
                      <span className="max-w-[100px] truncate text-[12.5px] font-medium text-ink-soft">{t.assignedTo.name}</span>
                    </span>
                  ) : (
                    <span className="chip bg-warning-50 text-[11px] text-warning-700 ring-1 ring-inset ring-warning-500/20">Unassigned</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs text-ink-faint">{timeAgo(t.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="divide-y divide-line md:hidden">
        {tickets.map((t) => (
          <Link key={t.id} to={`/tickets/${t.id}`} className="block p-4 transition-colors active:bg-slate-50">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-semibold text-ink-faint">{t.ticketId}</span>
                <p className="mt-0.5 text-[13.5px] font-medium leading-snug text-ink">{truncate(t.subject, 70)}</p>
              </div>
              <StatusBadge status={t.status} size="sm" />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <PriorityBadge priority={t.priority} size="sm" overridden={t.priorityOverridden} />
              <CategoryBadge category={t.category} size="sm" />
              <SentimentBadge sentiment={t.sentiment} size="sm" showIcon={false} />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11.5px] text-ink-faint">
              <span className="truncate">{t.customerName}</span>
              <span className="shrink-0">{timeAgo(t.createdAt)}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
