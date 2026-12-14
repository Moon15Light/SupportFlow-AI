import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ title = 'Could not load this data', message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-50 text-danger-600">
        <AlertTriangle className="h-6 w-6" strokeWidth={2} />
      </div>
      <h3 className="mt-4 text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-muted">
        {message || 'The request failed. Check your connection and try again.'}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          <RefreshCw className="h-4 w-4" />
          Try again
        </button>
      )}
    </div>
  );
}
