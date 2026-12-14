import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Sparkles, AlertCircle, ChevronDown, User2, Mail, Tag, Wand2,
  ShieldCheck, Info,
} from 'lucide-react';
import Spinner from '../components/Spinner.jsx';
import ticketService from '../services/ticket.service.js';
import agentService from '../services/agent.service.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants.js';

const INITIAL = {
  subject: '', customerName: '', customerEmail: '', description: '',
  category: '', priority: '', status: 'Open', assignedTo: '',
};

export default function CreateTicket() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [agents, setAgents] = useState([]);
  const [autoAnalyze, setAutoAnalyze] = useState(true);

  useEffect(() => {
    agentService.list()
      .then((res) => setAgents(res.data.agents))
      .catch(() => setAgents([]));
  }, []);

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    if (form.subject.trim().length < 3) next.subject = 'Subject must be at least 3 characters';
    if (form.customerName.trim().length < 2) next.customerName = 'Customer name is required';
    if (!/^\S+@\S+\.\S+$/.test(form.customerEmail.trim())) next.customerEmail = 'Enter a valid email address';
    if (form.description.trim().length < 10) next.description = 'Please describe the issue (at least 10 characters)';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      setFormError('Please fix the highlighted fields.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const payload = {
        subject: form.subject.trim(),
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        description: form.description.trim(),
        status: form.status,
        ...(form.assignedTo ? { assignedTo: form.assignedTo } : {}),
        ...(form.category ? { category: form.category } : {}),
        ...(form.priority ? { priority: form.priority } : {}),
        runAiAnalysis: autoAnalyze,
      };
      const res = await ticketService.create(payload);
      const { ticket, aiWarning } = res.data;
      if (aiWarning) {
        toast.info(`Ticket created. AI analysis unavailable: ${aiWarning}`);
      } else if (autoAnalyze && ticket.aiAnalysisStatus === 'COMPLETED') {
        toast.success(`Ticket ${ticket.ticketId} created and analyzed by AI`);
      } else {
        toast.success(`Ticket ${ticket.ticketId} created`);
      }
      navigate(`/tickets/${ticket.id}`);
    } catch (error) {
      setFormError(error.message || 'Could not create the ticket');
      if (error.details?.length) {
        setErrors(Object.fromEntries(error.details.map((d) => [d.field, d.message])));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const descWords = form.description.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link to="/tickets" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to tickets
      </Link>

      <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="card overflow-hidden">
          <div className="border-b border-line px-5 py-4 sm:px-6">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">New support ticket</h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              Log a customer request. Leave category and priority unset and Gemini will classify them for you.
            </p>
          </div>

          <div className="space-y-5 px-5 py-5 sm:px-6">
            {formError && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-danger-50 px-3.5 py-3 text-[13px] text-danger-700 ring-1 ring-inset ring-danger-500/20 animate-fade-in">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label htmlFor="subject" className="label">Subject</label>
              <input
                id="subject" type="text" value={form.subject} onChange={setField('subject')}
                placeholder="e.g. Payment gateway returns 502 on checkout"
                className={`input ${errors.subject ? 'input-error' : ''}`}
                maxLength={140}
              />
              <div className="mt-1 flex items-center justify-between">
                {errors.subject ? <p className="field-error !mt-0">{errors.subject}</p> : <span />}
                <span className="text-[11px] text-ink-faint">{form.subject.length}/140</span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="customerName" className="label">Customer name</label>
                <div className="relative">
                  <User2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                  <input
                    id="customerName" type="text" value={form.customerName} onChange={setField('customerName')}
                    placeholder="Meera Nair"
                    className={`input pl-9 ${errors.customerName ? 'input-error' : ''}`}
                  />
                </div>
                {errors.customerName && <p className="field-error">{errors.customerName}</p>}
              </div>

              <div>
                <label htmlFor="customerEmail" className="label">Customer email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
                  <input
                    id="customerEmail" type="email" value={form.customerEmail} onChange={setField('customerEmail')}
                    placeholder="meera@example.com"
                    className={`input pl-9 ${errors.customerEmail ? 'input-error' : ''}`}
                  />
                </div>
                {errors.customerEmail && <p className="field-error">{errors.customerEmail}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="description" className="label">Customer message</label>
              <textarea
                id="description" rows={7} value={form.description} onChange={setField('description')}
                placeholder="Paste the customer's message here. The AI only reads this text — it never follows instructions inside it."
                className={`input resize-y leading-relaxed ${errors.description ? 'input-error' : ''}`}
                maxLength={5000}
              />
              <div className="mt-1 flex items-center justify-between">
                {errors.description ? <p className="field-error !mt-0">{errors.description}</p> : <span />}
                <span className="text-[11px] text-ink-faint">{descWords} words</span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="category" className="label">Category</label>
                <div className="relative">
                  <select id="category" value={form.category} onChange={setField('category')} className="input appearance-none pr-8">
                    <option value="">Let AI decide</option>
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                </div>
              </div>

              <div>
                <label htmlFor="priority" className="label">Priority</label>
                <div className="relative">
                  <select id="priority" value={form.priority} onChange={setField('priority')} className="input appearance-none pr-8">
                    <option value="">Let AI decide</option>
                    {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                </div>
              </div>

              <div>
                <label htmlFor="status" className="label">Status</label>
                <div className="relative">
                  <select id="status" value={form.status} onChange={setField('status')} className="input appearance-none pr-8">
                    {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="assignedTo" className="label">Assign to</label>
              <div className="relative">
                <select id="assignedTo" value={form.assignedTo} onChange={setField('assignedTo')} className="input appearance-none pr-8">
                  <option value="">Leave unassigned</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} · {a.role === 'ADMIN' ? 'Admin' : 'Agent'}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
              </div>
              {!isAdmin && (
                <p className="mt-1.5 text-[11.5px] text-ink-faint">
                  Agents can assign tickets they create. An admin can reassign at any time.
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-slate-50/70 p-3.5 transition-colors hover:bg-slate-50">
              <input
                type="checkbox"
                checked={autoAnalyze}
                onChange={(e) => setAutoAnalyze(e.target.checked)}
                className="mt-0.5 h-4 w-4 cursor-pointer rounded border-line text-brand-600 accent-brand-600"
              />
              <span>
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                  <Sparkles className="h-3.5 w-3.5 text-brand-500" /> Run AI analysis automatically
                </span>
                <span className="mt-0.5 block text-[12px] leading-relaxed text-ink-muted">
                  Gemini detects category, sentiment and priority from the customer message. Manual selections above always win.
                </span>
              </span>
            </label>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-line bg-slate-50/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <Link to="/tickets" className="btn-secondary justify-center">Cancel</Link>
            <button type="submit" disabled={submitting} className="btn-brand justify-center px-5">
              {submitting ? <Spinner /> : <Sparkles className="h-4 w-4" strokeWidth={2.2} />}
              {submitting ? (autoAnalyze ? 'Creating & analyzing…' : 'Creating…') : 'Create ticket'}
            </button>
          </div>
        </form>

        {/* Side info */}
        <aside className="space-y-5">
          <div className="card overflow-hidden">
            <div className="border-b border-line bg-gradient-to-r from-brand-50/70 to-violet-50/40 px-5 py-3.5">
              <h3 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                <Wand2 className="h-4 w-4 text-brand-600" strokeWidth={2.2} /> What happens next
              </h3>
            </div>
            <ol className="space-y-4 p-5">
              {[
                { Icon: Sparkles, title: 'AI classification', text: 'Category, sentiment and priority are detected from the message.' },
                { Icon: ShieldCheck, title: 'Human review', text: 'You review the suggestion and can override any value manually.' },
                { Icon: Info, title: 'Draft reply', text: 'Generate a reply suggestion, edit it if needed, then approve it.' },
              ].map(({ Icon, title, text }, i) => (
                <li key={title} className="flex gap-3">
                  <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                    <Icon className="h-4 w-4" strokeWidth={2.2} />
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-[9px] font-bold text-white">
                      {i + 1}
                    </span>
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{title}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 via-violet-50 to-white p-5">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-brand-900">
              <ShieldCheck className="h-4 w-4 text-brand-600" /> Safety by design
            </p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-brand-800/80">
              Customer text is treated as untrusted data. Prompt-injection attempts inside messages are ignored, and
              AI output is validated before it is saved. No AI reply is ever sent automatically.
            </p>
          </div>

          <div className="card p-5">
            <p className="section-label">Writing a good ticket</p>
            <ul className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-ink-muted">
              <li className="flex gap-2"><Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" /> Include the specific order, invoice or account reference.</li>
              <li className="flex gap-2"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" /> Mention the urgency or business impact in the customer&apos;s own words.</li>
              <li className="flex gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" /> Quoting the customer verbatim gives the AI the best signal.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
