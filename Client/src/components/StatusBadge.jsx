import { Circle, Clock, PauseCircle, CheckCircle2, Archive } from 'lucide-react';
import cn from '../utils/cn.js';
import { statusLabel } from '../utils/constants.js';

const STYLES = {
  Open: { cls: 'bg-info-50 text-info-700 ring-1 ring-inset ring-info-500/20', Icon: Circle, dot: 'text-info-500' },
  InProgress: { cls: 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-500/20', Icon: Clock, dot: 'text-brand-500' },
  Pending: { cls: 'bg-warning-50 text-warning-700 ring-1 ring-inset ring-warning-500/20', Icon: PauseCircle, dot: 'text-warning-500' },
  Resolved: { cls: 'bg-success-50 text-success-700 ring-1 ring-inset ring-success-500/20', Icon: CheckCircle2, dot: 'text-success-500' },
  Closed: { cls: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-300/60', Icon: Archive, dot: 'text-slate-400' },
};

export default function StatusBadge({ status, size = 'md' }) {
  const style = STYLES[status] || STYLES.Open;
  const { Icon } = style;
  return (
    <span className={cn('chip', style.cls, size === 'sm' ? 'px-2 py-0.5 text-[11px]' : '')}>
      <Icon className={cn(size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5', style.dot)} strokeWidth={2.4} />
      {statusLabel(status)}
    </span>
  );
}
