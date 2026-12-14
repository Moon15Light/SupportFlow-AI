import { useEffect, useState } from 'react';
import {
  Sparkles, RefreshCw, Copy, Check, Send, Loader2, Wand2, ShieldCheck, AlertTriangle, PencilLine,
} from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';
import cn from '../utils/cn.js';

/**
 * AI reply workflow:
 *   Generate → edit if needed → approve (records in conversation) or copy.
 *   Nothing is ever sent externally — approval only saves to ticket history.
 */
export default function AIReplyEditor({
  ticket,
  onGenerate,
  onApprove,
  generating,
  approving,
  canEdit = true,
}) {
  const { toast } = useToast();
  const [draft, setDraft] = useState(ticket?.aiSuggestedReply || '');
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync when a new suggestion arrives from the server
  useEffect(() => {
    setDraft(ticket?.aiSuggestedReply || '');
    setEditing(false);
  }, [ticket?.aiSuggestedReply]);

  const hasDraft = draft.trim().length > 0;
  const modified = hasDraft && draft.trim() !== (ticket?.aiSuggestedReply || '').trim();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      toast.success('Reply copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not access the clipboard');
    }
  };

  const handleGenerate = async () => {
    if (hasDraft && !window.confirm('Generate a new suggestion? Your current draft will be replaced.')) return;
    await onGenerate?.();
  };

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-violet-50/60 via-brand-50/40 to-transparent px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm ring-1 ring-violet-100">
            <Wand2 className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <div>
            <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">AI Suggested Reply</h2>
            <p className="text-[11.5px] text-ink-muted">Draft only — a human must approve before it is recorded</p>
          </div>
        </div>
        {hasDraft && (
          <span className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-warning-50 px-2.5 py-1 text-[11px] font-semibold text-warning-700 ring-1 ring-inset ring-warning-500/20 sm:inline-flex">
            <AlertTriangle className="h-3 w-3" /> Not sent
          </span>
        )}
      </div>

      <div className="p-5">
        {!hasDraft ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-slate-50/60 px-6 py-10 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-sm shadow-brand-600/25">
              <Sparkles className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <h3 className="mt-3.5 text-[14.5px] font-semibold text-ink">No suggestion yet</h3>
            <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-muted">
              Ask Gemini to draft a professional response based on the customer&apos;s issue, category and sentiment.
            </p>
            {canEdit && (
              <button type="button" onClick={handleGenerate} disabled={generating} className="btn-brand mt-5">
                {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {generating ? 'Generating…' : 'Generate AI Reply'}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="relative">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                readOnly={!editing || !canEdit}
                rows={7}
                aria-label="AI suggested reply"
                className={cn(
                  'w-full resize-y rounded-xl border px-3.5 py-3 text-[13.5px] leading-relaxed text-ink transition-shadow',
                  editing
                    ? 'border-brand-300 bg-white focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10'
                    : 'border-line bg-slate-50/70 text-ink-soft',
                )}
              />
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-faint">
                <span className="inline-flex items-center gap-1.5">
                  {editing ? (
                    <><PencilLine className="h-3 w-3 text-brand-500" /> Editing draft — changes are not saved until you approve</>
                  ) : (
                    <><Sparkles className="h-3 w-3 text-brand-500" /> AI generated suggestion</>
                  )}
                </span>
                <span>{draft.trim().split(/\s+/).filter(Boolean).length} words</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onApprove?.({ reply: draft.trim(), messageId: ticket?.pendingAiMessageId })}
                disabled={approving || !hasDraft || !canEdit}
                className="btn-brand"
              >
                {approving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                {approving ? 'Approving…' : 'Approve Reply'}
              </button>

              <button type="button" onClick={handleGenerate} disabled={generating || !canEdit} className="btn-secondary">
                {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Regenerate
              </button>

              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                disabled={!canEdit}
                className={cn('btn-secondary', editing && 'border-brand-300 bg-brand-50 text-brand-700')}
              >
                <PencilLine className="h-4 w-4" />
                {editing ? 'Done editing' : 'Edit Reply'}
              </button>

              <button type="button" onClick={handleCopy} className="btn-ghost ml-auto">
                {copied ? <Check className="h-4 w-4 text-success-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            {modified && (
              <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-warning-700">
                <PencilLine className="h-3 w-3" /> Draft has been edited from the original AI suggestion.
              </p>
            )}

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-line">
              <Send className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" />
              <p className="text-[11.5px] leading-relaxed text-ink-muted">
                <span className="font-medium text-ink-soft">Nothing is sent externally.</span> Approving stores the reply in this
                ticket&apos;s conversation history and logs the action. Send it to the customer through your own email or helpdesk tool.
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
