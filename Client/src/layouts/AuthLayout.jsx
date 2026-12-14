import { Link } from 'react-router-dom';
import { Sparkles, Brain, ShieldCheck, BarChart3 } from 'lucide-react';

const FEATURES = [
  { Icon: Brain, title: 'AI ticket triage', text: 'Gemini classifies category, sentiment and priority the moment a ticket arrives.' },
  { Icon: ShieldCheck, title: 'Human-in-the-loop', text: 'AI drafts replies, but nothing is recorded or sent until an agent approves it.' },
  { Icon: BarChart3, title: 'Live analytics', text: 'Volume trends, workload and resolution rates computed from real ticket data.' },
];

export default function AuthLayout({ children, title, subtitle, footer }) {
  return (
    <div className="grid min-h-screen bg-brand-glow lg:grid-cols-[1.05fr_1fr]">
      {/* Left: brand panel */}
      <div className="relative hidden overflow-hidden bg-ink lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-[0.35]" aria-hidden />
        <div
          className="pointer-events-none absolute -left-24 -top-24 h-[28rem] w-[28rem] rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(circle, #6366F1 0%, transparent 70%)' }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-32 right-0 h-[26rem] w-[26rem] rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #8B5CF6 0%, transparent 70%)' }}
          aria-hidden
        />

        <div className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 shadow-sm">
            <Sparkles className="h-[18px] w-[18px] text-white" strokeWidth={2.4} />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-white">SupportFlow AI</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-balance text-[34px] font-semibold leading-[1.15] tracking-[-0.03em] text-white">
            Support that thinks ahead, with a human always in control.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-300">
            Triage every ticket in seconds. Review AI suggestions, approve with one click, and watch your
            support performance in real time.
          </p>

          <ul className="mt-9 space-y-4">
            {FEATURES.map(({ Icon, title: t, text }) => (
              <li key={t} className="flex gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-200 ring-1 ring-inset ring-white/10">
                  <Icon className="h-[17px] w-[17px]" strokeWidth={2.1} />
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-white">{t}</p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[12px] text-slate-500">
          AI suggestions are never sent automatically — an authorized agent must review and approve every reply.
        </p>
      </div>

      {/* Right: form */}
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-[400px]">
          <Link to="/" className="mb-8 inline-flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 shadow-sm">
              <Sparkles className="h-[18px] w-[18px] text-white" strokeWidth={2.4} />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">SupportFlow AI</span>
          </Link>

          <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink">{title}</h1>
          {subtitle && <p className="mt-1.5 text-[14px] text-ink-muted">{subtitle}</p>}

          <div className="mt-7">{children}</div>

          {footer && <div className="mt-6 text-center text-[13.5px] text-ink-muted">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
