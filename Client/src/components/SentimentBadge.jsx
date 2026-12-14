import { Smile, Meh, Frown } from 'lucide-react';
import cn from '../utils/cn.js';

const STYLES = {
  Positive: { cls: 'bg-success-50 text-success-700 ring-1 ring-inset ring-success-500/20', Icon: Smile },
  Neutral: { cls: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-300/60', Icon: Meh },
  Negative: { cls: 'bg-danger-50 text-danger-700 ring-1 ring-inset ring-danger-500/20', Icon: Frown },
};

export default function SentimentBadge({ sentiment, size = 'md', showIcon = true }) {
  const style = STYLES[sentiment] || STYLES.Neutral;
  const { Icon } = style;
  return (
    <span className={cn('chip', style.cls, size === 'sm' ? 'px-2 py-0.5 text-[11px]' : '')}>
      {showIcon && <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} strokeWidth={2.2} />}
      {sentiment}
    </span>
  );
}
