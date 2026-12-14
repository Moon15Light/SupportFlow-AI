import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-glow px-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-card">
        <Compass className="h-7 w-7" strokeWidth={1.9} />
      </span>
      <p className="mt-5 text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-faint">404</p>
      <h1 className="mt-1.5 text-[26px] font-semibold tracking-[-0.03em] text-ink">This page does not exist</h1>
      <p className="mt-2 max-w-sm text-[14px] text-ink-muted">
        The link may be broken or the ticket may have been deleted.
      </p>
      <Link to="/dashboard" className="btn-brand mt-6">
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </Link>
    </div>
  );
}
