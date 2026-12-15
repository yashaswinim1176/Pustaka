import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
      window.setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-[14px] border px-4 py-3.5 shadow-xl bg-[#1A1510]/90 backdrop-blur-xl text-[#F7F4EB] transition-all duration-200 ${
              toast.tone === 'success'
                ? 'border-[#A7C9B0]/45'
                : toast.tone === 'error'
                  ? 'border-[#F29B92]/50'
                  : 'border-[#E8DCC7]/25'
            }`}
          >
            {toast.tone === 'success' && (
              <CheckCircle2 className="h-5 w-5 text-[#A7C9B0] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            {toast.tone === 'error' && (
              <AlertCircle className="h-5 w-5 text-[#F29B92] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            {toast.tone === 'info' && (
              <Info className="h-5 w-5 text-[#D99A63] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <p className="text-sm leading-snug flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#E8DCC7]/70 hover:text-[#F7F4EB] p-1 -m-1 rounded-md transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
