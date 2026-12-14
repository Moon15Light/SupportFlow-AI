const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

/** "2 hours ago", "in 3 days" … */
export function timeAgo(input) {
  if (!input) return '—';
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  const seconds = (date.getTime() - Date.now()) / 1000;

  if (Math.abs(seconds) < 45) return 'just now';

  for (const [unit, secs] of UNITS) {
    if (Math.abs(seconds) >= secs) {
      return rtf.format(Math.round(seconds / secs), unit);
    }
  }
  return 'just now';
}

/** "14 Dec 2026, 2:31 pm" */
export function formatDateTime(input) {
  if (!input) return '—';
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(input) {
  if (!input) return '—';
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** "2h 15m" */
export function formatDuration(hours) {
  if (hours === null || hours === undefined) return '—';
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  const whole = Math.floor(hours);
  const minutes = Math.round((hours - whole) * 60);
  return minutes ? `${whole}h ${minutes}m` : `${whole}h`;
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?';
}

export function truncate(text = '', max = 90) {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** Deterministic soft avatar colour derived from a name. */
export function avatarTone(name = '') {
  const tones = [
    'bg-brand-50 text-brand-700 ring-brand-100',
    'bg-success-50 text-success-700 ring-success-100',
    'bg-warning-50 text-warning-700 ring-warning-100',
    'bg-info-50 text-info-700 ring-info-100',
    'bg-purple-50 text-purple-700 ring-purple-100',
    'bg-rose-50 text-rose-700 ring-rose-100',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 997;
  return tones[hash % tones.length];
}
