import cn from '../utils/cn.js';

const TONES = {
  brand: 'bg-brand-50 text-brand-600',
  success: 'bg-success-50 text-success-600',
  warning: 'bg-warning-50 text-warning-600',
  danger: 'bg-danger-50 text-danger-600',
  info: 'bg-info-50 text-info-600',
  slate: 'bg-slate-100 text-slate-600',
};

export default function StatsCard({ label, value, icon: Icon, tone = 'brand', hint, loading = false, delta }) {
  return (
    <div className="card card-hover relative overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-ink-muted">{label}</p>
          {loading ? (
            <div className="skeleton mt-2 h-8 w-20" />
          ) : (
            <p className="mt-1.5 text-[30px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">
              {value ?? 0}
            </p>
          )}
        </div>
        {Icon && (
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', TONES[tone])}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
        )}
      </div>
      {(hint || delta) && !loading && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-faint">
          {delta && (
            <span className={cn('font-semibold', delta.startsWith('-') ? 'text-danger-600' : 'text-success-600')}>
              {delta}
            </span>
          )}
          {hint}
        </p>
      )}
    </div>
  );
}
