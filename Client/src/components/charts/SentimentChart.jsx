import { Smile, Meh, Frown } from 'lucide-react';

const TONES = {
  Positive: { bar: 'bg-success-500', soft: 'bg-success-50 text-success-700', Icon: Smile },
  Neutral: { bar: 'bg-slate-400', soft: 'bg-slate-100 text-slate-600', Icon: Meh },
  Negative: { bar: 'bg-danger-500', soft: 'bg-danger-50 text-danger-700', Icon: Frown },
};

/** Horizontal sentiment distribution — clean, readable at a glance. */
export default function SentimentChart({ data = [], loading }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="card p-5">
      <div>
        <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Sentiment distribution</h3>
        <p className="mt-0.5 text-[12px] text-ink-muted">Understanding how customers feel</p>
      </div>

      <div className="mt-5 space-y-5">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="skeleton h-3.5 w-24" />
              <div className="skeleton h-2 w-full rounded-full" />
            </div>
          ))
          : data.map((entry) => {
            const tone = TONES[entry.name] || TONES.Neutral;
            const { Icon } = tone;
            const pct = total ? Math.round((entry.value / total) * 100) : 0;
            return (
              <div key={entry.name}>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[13px] font-medium text-ink-soft">
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-lg ${tone.soft}`}>
                      <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </span>
                    {entry.name}
                  </span>
                  <span className="text-[12.5px] text-ink-muted">
                    <span className="font-semibold text-ink tabular-nums">{entry.value}</span>
                    <span className="ml-1.5 text-[11px] text-ink-faint tabular-nums">{pct}%</span>
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${tone.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
