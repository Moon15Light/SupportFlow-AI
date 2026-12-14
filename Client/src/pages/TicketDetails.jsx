import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Mail, User2, Calendar, Clock, ChevronDown, Send, Trash2,
  AlertTriangle, Pencil, Check, X, History, MessageSquare, Lock, Sparkles,
  ShieldCheck, Loader2, RefreshCw,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import PriorityBadge from '../components/PriorityBadge.jsx';
import SentimentBadge from '../components/SentimentBadge.jsx';
import CategoryBadge from '../components/CategoryBadge.jsx';
import AIAnalysisCard from '../components/AIAnalysisCard.jsx';
import AIReplyEditor from '../components/AIReplyEditor.jsx';
import ActivityTimeline from '../components/ActivityTimeline.jsx';
import Avatar from '../components/Avatar.jsx';
import Modal from '../components/Modal.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Spinner from '../components/Spinner.jsx';
import ticketService from '../services/ticket.service.js';
import aiService from '../services/ai.service.js';
import agentService from '../services/agent.service.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { STATUSES, PRIORITIES, CATEGORIES } from '../utils/constants.js';
import { formatDateTime, timeAgo } from '../utils/formatters.js';
import cn from '../utils/cn.js';

/* ────────────────────────── Small pieces ────────────────────────── */

function InlineSelect({ value, options, onChange, disabled, ariaLabel, className }) {
  return (
    <div className={cn('relative', className)}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-label={ariaLabel}
        className="w-full cursor-pointer appearance-none rounded-lg border border-transparent bg-transparent py-1 pl-0 pr-5 text-[13px] font-medium text-ink transition-colors hover:border-line hover:bg-slate-50 focus:border-brand-400 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-0.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
    </div>
  );
}

function Field({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-muted">
        <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-faint">{label}</p>
        <div className="mt-0.5 text-[13px] text-ink-soft">{children}</div>
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  const isCustomer = message.senderType === 'CUSTOMER';
  const isAi = message.senderType === 'AI';
  const isAgent = message.senderType === 'AGENT';

  if (isCustomer) {
    return (
      <div className="flex gap-3">
        <Avatar name={message.sender?.name || 'Customer'} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-[13px] font-semibold text-ink">Customer</span>
            <span className="text-[11px] text-ink-faint" title={formatDateTime(message.createdAt)}>{timeAgo(message.createdAt)}</span>
          </div>
          <div className="mt-1.5 rounded-2xl rounded-tl-md border border-line bg-white px-3.5 py-2.5 shadow-card">
            <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-soft">{message.message}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-row-reverse gap-3">
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1',
          isAi ? 'bg-violet-50 text-violet-600 ring-violet-100' : 'bg-brand-50 text-brand-600 ring-brand-100',
        )}
      >
        {isAi ? <Sparkles className="h-4 w-4" strokeWidth={2.2} /> : <ShieldCheck className="h-4 w-4" strokeWidth={2.2} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5">
          <span className="text-[11px] text-ink-faint" title={formatDateTime(message.createdAt)}>{timeAgo(message.createdAt)}</span>
          <span className="text-[13px] font-semibold text-ink">
            {isAi ? 'AI suggestion' : message.sender?.name || 'Agent'}
          </span>
          {isAgent && message.sender?.role && (
            <span className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-faint">
              {message.sender.role === 'ADMIN' ? 'Admin' : 'Agent'}
            </span>
          )}
        </div>
        <div
          className={cn(
            'mt-1.5 rounded-2xl rounded-tr-md px-3.5 py-2.5',
            isAi
              ? 'border border-dashed border-violet-200 bg-violet-50/60'
              : 'bg-ink text-white shadow-sm',
          )}
        >
          <p className={cn('whitespace-pre-wrap text-[13.5px] leading-relaxed', isAi ? 'text-violet-900/90' : 'text-white/95')}>
            {message.message}
          </p>
        </div>
        {isAi && (
          <p className="mt-1.5 flex items-center justify-end gap-1.5 text-[11px] text-ink-faint">
            {message.isApproved
              ? <><Check className="h-3 w-3 text-success-600" /> Approved &amp; recorded by an agent</>
              : <><Lock className="h-3 w-3" /> Draft suggestion — not sent to the customer</>}
          </p>
        )}
        {isAgent && !message.isAiGenerated && (
          <p className="mt-1.5 text-right text-[11px] text-ink-faint">Reply recorded in the ticket thread</p>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────── Page ────────────────────────── */

export default function TicketDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();

  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [activity, setActivity] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState({});           // { status: true, assign: true … }
  const [analyzing, setAnalyzing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [tab, setTab] = useState('conversation');
  const replyRef = useRef(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [t, m, a] = await Promise.all([
        ticketService.get(id),
        ticketService.messages(id),
        ticketService.activity(id),
      ]);
      setTicket(t.data.ticket);
      setMessages(m.data.messages);
      setActivity(a.data.activity);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    agentService.list().then((res) => setAgents(res.data.agents)).catch(() => setAgents([]));
  }, []);

  // Access: agents can only edit tickets assigned to them or created by them
  const canEdit = useMemo(() => {
    if (!ticket || !user) return false;
    if (isAdmin) return true;
    return ticket.assignedTo?.id === user.id || ticket.createdBy?.id === user.id;
  }, [ticket, user, isAdmin]);

  const pendingAiMessage = useMemo(
    () => [...messages].reverse().find((m) => m.isAiGenerated && !m.isApproved),
    [messages],
  );

  const ticketForEditor = useMemo(
    () => (ticket ? { ...ticket, pendingAiMessageId: pendingAiMessage?.id, aiSuggestedReply: ticket.aiSuggestedReply || pendingAiMessage?.message || null } : null),
    [ticket, pendingAiMessage],
  );

  const run = async (key, fn, successMessage) => {
    setBusy((b) => ({ ...b, [key]: true }));
    try {
      await fn();
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(err.message || 'Action failed');
    } finally {
      setBusy((b) => ({ ...b, [key]: false }));
    }
  };

  const handleStatus = (status) => run('status', async () => {
    const res = await ticketService.setStatus(id, status);
    setTicket(res.data.ticket);
    await load({ silent: true });
  }, `Status updated to ${STATUSES.find((s) => s.value === status)?.label || status}`);

  const handlePriority = (priority) => run('priority', async () => {
    const res = await ticketService.setPriority(id, priority);
    setTicket(res.data.ticket);
    await load({ silent: true });
  }, `Priority set to ${priority}`);

  const handleCategory = (category) => run('category', async () => {
    const res = await ticketService.update(id, { category });
    setTicket(res.data.ticket);
    await load({ silent: true });
  }, `Category set to ${category}`);

  const handleAssign = (assignedTo) => run('assign', async () => {
    const res = await ticketService.assign(id, assignedTo || null);
    setTicket(res.data.ticket);
    await load({ silent: true });
  }, assignedTo ? 'Ticket assigned' : 'Ticket unassigned');

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const res = await aiService.analyze(id);
      setTicket(res.data.ticket);
      await load({ silent: true });
      toast.success('AI analysis complete');
    } catch (err) {
      toast.error(err.message);
      await load({ silent: true });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await aiService.generateReply(id);
      setTicket(res.data.ticket);
      await load({ silent: true });
      toast.success('AI reply suggestion generated — review it before approving');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async ({ reply, messageId }) => {
    setApproving(true);
    try {
      const res = await aiService.approveReply(id, messageId ? { messageId, reply } : { reply });
      setTicket(res.data.ticket);
      await load({ silent: true });
      toast.success('Reply approved and recorded in the conversation');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setApproving(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSendingMessage(true);
    try {
      await ticketService.addMessage(id, replyText.trim());
      setReplyText('');
      await load({ silent: true });
      toast.success('Reply added to the conversation');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await ticketService.remove(id);
      toast.success('Ticket deleted');
      navigate('/tickets');
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  /* ── Loading / error states ── */
  if (loading) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-4 w-32" />
        <div className="card p-6">
          <div className="skeleton h-3 w-20" />
          <div className="mt-3 skeleton h-7 w-2/3" />
          <div className="mt-4 flex gap-2">
            <div className="skeleton h-7 w-24 rounded-full" />
            <div className="skeleton h-7 w-24 rounded-full" />
            <div className="skeleton h-7 w-24 rounded-full" />
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <div className="card h-96" />
          <div className="space-y-5">
            <div className="card h-56" />
            <div className="card h-64" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !ticket) {
    const forbidden = error.status === 403 || error.status === 404;
    return (
      <div className="card">
        <ErrorState
          title={forbidden ? 'You cannot view this ticket' : 'Ticket could not be loaded'}
          message={
            forbidden
              ? 'This ticket does not exist or is assigned to another agent. Ask an admin to grant you access.'
              : error.message
          }
          onRetry={forbidden ? undefined : () => load()}
        />
        <div className="flex justify-center pb-8">
          <Link to="/tickets" className="btn-secondary btn-sm"><ArrowLeft className="h-4 w-4" /> Back to tickets</Link>
        </div>
      </div>
    );
  }

  if (!ticket) return null;

  return (
    <div className="space-y-5">
      {/* Back + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/tickets" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to tickets
        </Link>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => load({ silent: true })} className="btn-secondary btn-sm">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          {isAdmin && (
            <button type="button" onClick={() => setDeleteOpen(true)} className="btn-secondary btn-sm text-danger-600 hover:bg-danger-50 hover:text-danger-700">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          )}
        </div>
      </div>

      {/* Header card */}
      <section className="card overflow-hidden">
        <div className="border-b border-line px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11.5px] font-semibold text-ink-soft">
              {ticket.ticketId}
            </span>
            <StatusBadge status={ticket.status} size="sm" />
            <PriorityBadge priority={ticket.priority} size="sm" overridden={ticket.priorityOverridden} />
            <SentimentBadge sentiment={ticket.sentiment} size="sm" />
            <CategoryBadge category={ticket.category} size="sm" />
          </div>

          <h2 className="mt-3 text-balance text-[21px] font-semibold leading-snug tracking-[-0.02em] text-ink sm:text-[23px]">
            {ticket.subject}
          </h2>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> Created {timeAgo(ticket.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" /> Updated {timeAgo(ticket.updatedAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <User2 className="h-3.5 w-3.5" /> Created by {ticket.createdBy?.name || 'Unknown'}
            </span>
          </div>
        </div>

        {/* Action bar */}
        <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-white px-5 py-3">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-faint">Status</p>
            <InlineSelect
              value={ticket.status}
              ariaLabel="Change status"
              disabled={!canEdit || busy.status}
              options={STATUSES}
              onChange={handleStatus}
            />
          </div>
          <div className="bg-white px-5 py-3">
            <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-faint">
              Priority {ticket.priorityOverridden && <span className="text-warning-600">· manual</span>}
            </p>
            <InlineSelect
              value={ticket.priority}
              ariaLabel="Change priority"
              disabled={!canEdit || busy.priority}
              options={PRIORITIES}
              onChange={handlePriority}
            />
          </div>
          <div className="bg-white px-5 py-3">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-faint">Category</p>
            <InlineSelect
              value={ticket.category}
              ariaLabel="Change category"
              disabled={!canEdit || busy.category}
              options={CATEGORIES}
              onChange={handleCategory}
            />
          </div>
          <div className="bg-white px-5 py-3">
            <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-faint">
              Assignee {!isAdmin && <Lock className="h-2.5 w-2.5" />}
            </p>
            <InlineSelect
              value={ticket.assignedTo?.id || ''}
              ariaLabel="Assign ticket"
              disabled={busy.assign || (!isAdmin && ticket.assignedTo?.id && ticket.assignedTo.id !== user?.id)}
              options={[{ value: '', label: 'Unassigned' }, ...agents.map((a) => ({ value: a.id, label: `${a.name}${a.id === user?.id ? ' (you)' : ''}` }))]}
              onChange={handleAssign}
            />
          </div>
        </div>

        {!canEdit && (
          <div className="flex items-start gap-2.5 border-t border-line bg-slate-50 px-5 py-3 text-[12.5px] text-ink-muted sm:px-6">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Read-only access — this ticket is assigned to {ticket.assignedTo?.name || 'another agent'}. You can view it, but only the assignee or an admin can make changes.
          </div>
        )}
      </section>

      {/* Main grid */}
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Left column */}
        <div className="space-y-5">
          {/* Conversation */}
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-info-50 text-info-600">
                  <MessageSquare className="h-4 w-4" strokeWidth={2.2} />
                </span>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Conversation</h3>
                  <p className="text-[11.5px] text-ink-muted">
                    {messages.length} message{messages.length === 1 ? '' : 's'} · customer, agents and AI drafts
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 px-5 py-5">
              {messages.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-ink-muted">No messages on this ticket yet.</p>
              ) : (
                messages.map((m) => <MessageBubble key={m.id} message={m} />)
              )}
            </div>

            {canEdit && (
              <form onSubmit={handleSendMessage} className="border-t border-line bg-slate-50/60 px-5 py-4">
                <label htmlFor="manual-reply" className="label">Add an agent reply</label>
                <textarea
                  id="manual-reply"
                  ref={replyRef}
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a response to record in this ticket thread…"
                  className="input resize-y bg-white leading-relaxed"
                  maxLength={5000}
                />
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <p className="text-[11.5px] text-ink-faint">
                    Recorded in the ticket history. No external email is sent.
                  </p>
                  <button type="submit" disabled={sendingMessage || !replyText.trim()} className="btn-primary btn-sm shrink-0">
                    {sendingMessage ? <Spinner className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
                    Add reply
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Activity */}
          <section className="card overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <History className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <div>
                <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Activity history</h3>
                <p className="text-[11.5px] text-ink-muted">Every change to this ticket, in order</p>
              </div>
            </div>
            <div className="py-4">
              <ActivityTimeline items={activity} emptyText="No activity recorded for this ticket yet." />
            </div>
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <AIAnalysisCard ticket={ticket} analyzing={analyzing} onAnalyze={handleAnalyze} canAnalyze={canEdit} />

          <AIReplyEditor
            ticket={ticketForEditor}
            onGenerate={handleGenerate}
            onApprove={handleApprove}
            generating={generating}
            approving={approving}
            canEdit={canEdit}
          />

          {/* Customer details */}
          <section className="card overflow-hidden">
            <div className="border-b border-line px-5 py-3.5">
              <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Customer</h3>
            </div>
            <div className="divide-y divide-line px-5 py-1">
              <Field icon={User2} label="Name">{ticket.customerName}</Field>
              <Field icon={Mail} label="Email">
                <a href={`mailto:${ticket.customerEmail}`} className="break-all font-medium text-brand-600 hover:text-brand-700 hover:underline">
                  {ticket.customerEmail}
                </a>
              </Field>
              <Field icon={Calendar} label="First contact">{formatDateTime(ticket.createdAt)}</Field>
            </div>
            <div className="border-t border-line bg-slate-50/60 px-5 py-4">
              <p className="section-label">Original message</p>
              <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-soft">{ticket.description}</p>
            </div>
          </section>
        </div>
      </div>

      {/* Delete confirmation */}
      <Modal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Delete this ticket?"
        description="This action cannot be undone."
        footer={
          <>
            <button type="button" onClick={() => setDeleteOpen(false)} disabled={deleting} className="btn-secondary">Cancel</button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="btn-danger">
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {deleting ? 'Deleting…' : 'Delete ticket'}
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-xl bg-danger-50 p-4 ring-1 ring-inset ring-danger-500/20">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger-600" />
          <div className="text-[13px] leading-relaxed text-danger-800">
            <p className="font-semibold">{ticket.ticketId} — {ticket.subject}</p>
            <p className="mt-1 text-danger-700/90">
              The ticket, its {messages.length} message{messages.length === 1 ? '' : 's'} and its activity history will be permanently removed.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
