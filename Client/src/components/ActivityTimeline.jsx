import {
  Plus, UserPlus, RefreshCw, Sparkles, ShieldCheck, MessageSquare, Brain,
  AlertTriangle, PencilLine, Trash2, UserMinus, Activity, UserCog,
} from 'lucide-react';
import Avatar from './Avatar.jsx';
import { timeAgo, formatDateTime } from '../utils/formatters.js';
import { ACTION_LABELS } from '../utils/constants.js';
import cn from '../utils/cn.js';

const STYLES = {
  TICKET_CREATED: { Icon: Plus, cls: 'bg-info-50 text-info-600 ring-info-100' },
  TICKET_UPDATED: { Icon: PencilLine, cls: 'bg-slate-100 text-slate-600 ring-slate-200' },
  TICKET_DELETED: { Icon: Trash2, cls: 'bg-danger-50 text-danger-600 ring-danger-100' },
  TICKET_ASSIGNED: { Icon: UserPlus, cls: 'bg-brand-50 text-brand-600 ring-brand-100' },
  TICKET_UNASSIGNED: { Icon: UserMinus, cls: 'bg-warning-50 text-warning-600 ring-warning-100' },
  STATUS_CHANGED: { Icon: RefreshCw, cls: 'bg-violet-50 text-violet-600 ring-violet-100' },
  PRIORITY_CHANGED: { Icon: RefreshCw, cls: 'bg-warning-50 text-warning-600 ring-warning-100' },
  PRIORITY_OVERRIDDEN: { Icon: PencilLine, cls: 'bg-warning-50 text-warning-600 ring-warning-100' },
  AI_ANALYSIS_COMPLETED: { Icon: Brain, cls: 'bg-brand-50 text-brand-600 ring-brand-100' },
  AI_ANALYSIS_FAILED: { Icon: AlertTriangle, cls: 'bg-warning-50 text-warning-600 ring-warning-100' },
  AI_REPLY_GENERATED: { Icon: Sparkles, cls: 'bg-violet-50 text-violet-600 ring-violet-100' },
  AI_REPLY_APPROVED: { Icon: ShieldCheck, cls: 'bg-success-50 text-success-600 ring-success-100' },
  MESSAGE_ADDED: { Icon: MessageSquare, cls: 'bg-info-50 text-info-600 ring-info-100' },
  AGENT_CREATED: { Icon: UserCog, cls: 'bg-brand-50 text-brand-600 ring-brand-100' },
  AGENT_UPDATED: { Icon: UserCog, cls: 'bg-slate-100 text-slate-600 ring-slate-200' },
  AGENT_DELETED: { Icon: Trash2, cls: 'bg-danger-50 text-danger-600 ring-danger-100' },
};

export default function ActivityTimeline({ items = [], loading = false, emptyText = 'No activity recorded yet.' }) {
  if (loading) {
    return (
      <div className="space-y-4 p-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <div className="skeleton h-8 w-8 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-3 w-2/3" />
              <div className="skeleton h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center px-6 py-10 text-center">
        <Activity className="h-6 w-6 text-ink-faint" strokeWidth={1.8} />
        <p className="mt-2.5 text-[13px] text-ink-muted">{emptyText}</p>
      </div>
    );
  }

  return (
    <ol className="relative space-y-0 px-5">
      {items.map((item, index) => {
        const style = STYLES[item.action] || { Icon: Activity, cls: 'bg-slate-100 text-slate-600 ring-slate-200' };
        const { Icon } = style;
        return (
          <li key={item.id} className="relative flex gap-3.5 pb-5 last:pb-2">
            {index < items.length - 1 && (
              <span className="absolute left-[15px] top-8 h-[calc(100%-1.75rem)] w-px bg-line" aria-hidden />
            )}
            <span className={cn('relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1', style.cls)}>
              <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <p className="text-[12.5px] leading-snug text-ink-soft">
                <span className="font-semibold text-ink">{item.user?.name || 'System'}</span>{' '}
                <span className="text-ink-muted">{ACTION_LABELS[item.action] || item.action.toLowerCase()}</span>
              </p>
              {item.details && <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">{item.details}</p>}
              <p className="mt-1 text-[11px] text-ink-faint" title={formatDateTime(item.createdAt)}>
                {timeAgo(item.createdAt)}
                {item.ticket && (
                  <>
                    {' · '}
                    <span className="font-mono font-medium text-ink-muted">{item.ticket.ticketId}</span>
                  </>
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export { Avatar };
