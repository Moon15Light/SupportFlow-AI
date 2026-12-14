import cn from '../utils/cn.js';
import { initials, avatarTone } from '../utils/formatters.js';

const SIZES = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-[11px]', md: 'h-9 w-9 text-xs', lg: 'h-12 w-12 text-sm' };

export default function Avatar({ name = '', size = 'md', className }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-1',
        SIZES[size],
        avatarTone(name),
        className,
      )}
      title={name}
    >
      {initials(name)}
    </span>
  );
}
