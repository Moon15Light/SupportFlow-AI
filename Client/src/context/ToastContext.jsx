import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  success: { icon: CheckCircle2, ring: 'ring-success-500/20', iconColor: 'text-success-600', bar: 'bg-success-500' },
  error: { icon: AlertCircle, ring: 'ring-danger-500/20', iconColor: 'text-danger-600', bar: 'bg-danger-500' },
  info: { icon: Info, ring: 'ring-info-500/20', iconColor: 'text-info-600', bar: 'bg-info-500' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message, type = 'info', duration = 4200) => {
    idRef.current += 1;
    const id = idRef.current;
    setToasts((current) => [...current.slice(-3), { id, message, type }]);
    if (duration > 0) setTimeout(() => dismiss(id), duration);
    return id;
  }, [dismiss]);

  const value = useMemo(
    () => ({
      toast: {
        success: (msg) => push(msg, 'success'),
        error: (msg) => push(msg, 'error'),
        info: (msg) => push(msg, 'info'),
      },
      dismiss,
    }),
    [push, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:px-6">
        {toasts.map((t) => {
          const style = STYLES[t.type] || STYLES.info;
          const Icon = style.icon;
          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-3 rounded-xl bg-white px-4 py-3 shadow-pop ring-1 ${style.ring}`}
            >
              <Icon className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${style.iconColor}`} strokeWidth={2.2} />
              <p className="flex-1 text-[13.5px] leading-snug text-ink-soft">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="rounded-md p-0.5 text-ink-faint transition-colors hover:bg-slate-100 hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

export default ToastContext;
