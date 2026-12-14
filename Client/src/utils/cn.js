/** Tiny classnames helper — joins truthy strings. */
export default function cn(...parts) {
  return parts.filter(Boolean).join(' ');
}
