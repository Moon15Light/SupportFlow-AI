import { CreditCard, Wrench, UserCog, Truck, MessagesSquare } from 'lucide-react';
import cn from '../utils/cn.js';

const STYLES = {
  Billing: { cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-500/20', Icon: CreditCard },
  Technical: { cls: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-500/20', Icon: Wrench },
  Account: { cls: 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-500/20', Icon: UserCog },
  Delivery: { cls: 'bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-500/20', Icon: Truck },
  General: { cls: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-300/60', Icon: MessagesSquare },
};

export default function CategoryBadge({ category, size = 'md' }) {
  const style = STYLES[category] || STYLES.General;
  const { Icon } = style;
  return (
    <span className={cn('chip', style.cls, size === 'sm' ? 'px-2 py-0.5 text-[11px]' : '')}>
      <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} strokeWidth={2.2} />
      {category}
    </span>
  );
}
