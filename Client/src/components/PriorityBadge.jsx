import { ArrowDown, Minus, ArrowUp } from 'lucide-react';
import cn from '../utils/cn.js';

const STYLES = {
  High: { cls: 'bg-danger-50 text-danger-700 ring-1 ring-inset ring-danger-500/20', Icon: ArrowUp },
  Medium: { cls: 'bg-warning-50 text-warning-700 ring-1 ring-inset ring-warning-500/20', Icon: Minus },
  Low: { cls: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-300/60', Icon: ArrowDown },
};

export default function PriorityBadge({ priority, size = 'md', overridden = false }) {
  const style = STYLES[priority] || STYLES.Medium;
  const { Icon } = style;
  return (
    <span
      className={cn('chip', style.cls, size === 'sm' ? 'px-2 py-0.5 text-[11px]' : '')}
      title={overridden ? 'Manually overridden by an agent' : 'AI-assigned priority'}
    >
      <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} strokeWidth={2.6} />
      {priority}
      {overridden && <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-current opacity-60" aria-hidden />}
    </span>
  );
}
