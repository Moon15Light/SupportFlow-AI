import { Sparkles, RefreshCw, Brain, AlertTriangle, PencilLine, Loader2, CheckCircle2 } from 'lucide-react';
import CategoryBadge from './CategoryBadge.jsx';
import SentimentBadge from './SentimentBadge.jsx';
import PriorityBadge from './PriorityBadge.jsx';
import { formatDateTime } from '../utils/formatters.js';

function Row({ label, children, overridden }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted">
        {label}
        {overridden && (
          <span className="inline-flex items-center gap-1 rounded-md bg-warning-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning-700">
            <PencilLine className="h-2.5 w-2.5" /> Manual
          </span>
        )}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function AIAnalysisCard({ ticket, analyzing, onAnalyze, canAnalyze = true }) {
  const status = ticket?.aiAnalysisStatus;
  const isPending = status === 'PENDING';
  const isFailed = status === 'FAILED';
  const isCompleted = status === 'COMPLETED';

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-brand-50/70 via-violet-50/40 to-transparent px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
            <Brain className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <div>
            <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">AI Analysis</h2>
            <p className="text-[11.5px] text-ink-muted">Gemini classification &amp; reasoning</p>
          </div>
        </div>
        {canAnalyze && (
          <button
            type="button"
            onClick={onAnalyze}
            disabled={analyzing}
            className="btn-secondary btn-sm"
            title="Re-run AI classification"
          >
            {analyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isCompleted ? 'Re-analyze' : 'Analyze'}</span>
          </button>
        )}
      </div>

      <div className="px-5 py-2">
        {isPending && (
          <div className="my-3 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5 ring-1 ring-inset ring-line">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" />
            <div>
              <p className="text-[13px] font-medium text-ink-soft">Analysis pending</p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                This ticket has not been analyzed by AI yet. Run the analysis to get a suggested category, priority and sentiment.
              </p>
            </div>
          </div>
        )}

        {isFailed && (
          <div className="my-3 flex items-start gap-2.5 rounded-xl bg-warning-50 p-3.5 ring-1 ring-inset ring-warning-500/20">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" />
            <div>
              <p className="text-[13px] font-medium text-warning-800">AI analysis unavailable</p>
              <p className="mt-0.5 text-xs leading-relaxed text-warning-700/90">
                The ticket was saved with safe defaults
                {ticket.aiReason ? '' : ' and the AI could not classify it'}. Make sure GEMINI_API_KEY is configured on the server, then retry.
              </p>
            </div>
          </div>
        )}

        <dl className="divide-y divide-line">
          <Row label="Category" overridden={ticket?.categoryOverridden}>
            <CategoryBadge category={ticket?.category} size="sm" />
          </Row>
          <Row label="Sentiment" overridden={ticket?.sentimentOverridden}>
            <SentimentBadge sentiment={ticket?.sentiment} size="sm" />
          </Row>
          <Row label="Priority" overridden={ticket?.priorityOverridden}>
            <PriorityBadge priority={ticket?.priority} size="sm" overridden={ticket?.priorityOverridden} />
          </Row>
        </dl>

        {isCompleted && ticket?.aiReason && (
          <div className="mb-3 mt-1 rounded-xl bg-slate-50 p-3.5 ring-1 ring-inset ring-line">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-faint">
              <Sparkles className="h-3 w-3 text-brand-500" /> Reasoning
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{ticket.aiReason}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-3.5 pt-1 text-[11px] text-ink-faint">
          {ticket?.aiAnalyzedAt && (
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-success-500" /> Analyzed {formatDateTime(ticket.aiAnalyzedAt)}
            </span>
          )}
          {ticket?.replyApprovedAt && (
            <span className="inline-flex items-center gap-1 text-success-700">
              <CheckCircle2 className="h-3 w-3" /> Reply approved {formatDateTime(ticket.replyApprovedAt)}
            </span>
          )}
          {ticket?.priorityOverridden && (
            <span className="inline-flex items-center gap-1 text-warning-700">
              <PencilLine className="h-3 w-3" /> Priority manually set by an agent
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
