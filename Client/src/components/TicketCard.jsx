import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import PriorityBadge from './PriorityBadge.jsx';
import SentimentBadge from './SentimentBadge.jsx';
import Avatar from './Avatar.jsx';
import { timeAgo, truncate } from '../utils/formatters.js';

/** Compact card used on the dashboard lists. */
export default function TicketCard({ ticket, showSentiment = true }) {
  return (
    <Link
      to={`/tickets/${ticket.id}`}
      className="group block rounded-xl border border-transparent px-3 py-3 transition-colors hover:border-line hover:bg-slate-50/80"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px] font-semibold text-ink-faint">{ticket.ticketId}</span>
            <PriorityBadge priority={ticket.priority} size="sm" overridden={ticket.priorityOverridden} />
          </div>
          <p className="mt-1 text-[13px] font-medium leading-snug text-ink group-hover:text-brand-700">
            {truncate(ticket.subject, 62)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-ink-faint">{ticket.customerName}</p>
        </div>
        <StatusBadge status={ticket.status} size="sm" />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {ticket.assignedTo ? (
            <>
              <Avatar name={ticket.assignedTo.name} size="xs" />
              <span className="text-[11.5px] text-ink-muted">{ticket.assignedTo.name}</span>
            </>
          ) : (
            <span className="text-[11.5px] font-medium text-warning-600">Unassigned</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {showSentiment && <SentimentBadge sentiment={ticket.sentiment} size="sm" showIcon={false} />}
          <span className="inline-flex items-center gap-1 text-[11px] text-ink-faint">
            <Clock className="h-3 w-3" /> {timeAgo(ticket.createdAt)}
          </span>
        </div>
      </div>
    </Link>
  );
}
