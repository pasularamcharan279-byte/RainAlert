import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useExplorer } from '../../context/ExplorerContext';

const ICONS = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  error: XCircle,
};

const STYLES = {
  success: 'border-[#43D9C5]/30 text-[#43D9C5]',
  info: 'border-[#6C8CFF]/30 text-[#6C8CFF]',
  warning: 'border-amber-400/30 text-amber-300',
  error: 'border-rose-400/30 text-rose-400',
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useExplorer();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[1200] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon = ICONS[toast.variant];
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto glass-panel-strong flex items-start gap-3 rounded-xl px-4 py-3 animate-fade-up border ${STYLES[toast.variant]}`}
          >
            <Icon className="h-4.5 w-4.5 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#F8FAFC]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 truncate text-xs text-[#94A3B8]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-0.5 text-[#94A3B8] hover:bg-white/10 hover:text-white transition"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
