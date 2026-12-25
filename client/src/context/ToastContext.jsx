import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const dismissToast = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success', duration = 4000) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    timersRef.current[id] = setTimeout(() => dismissToast(id), duration);
    return id;
  }, [dismissToast]);

  const styles = {
    success: { icon: CheckCircle2, cls: 'bg-slate-900 text-white border-emerald-500/40', iconCls: 'text-emerald-400' },
    error: { icon: XCircle, cls: 'bg-rose-950 text-white border-rose-500/40', iconCls: 'text-rose-400' },
    warning: { icon: AlertTriangle, cls: 'bg-amber-950 text-white border-amber-500/40', iconCls: 'text-amber-400' },
    info: { icon: Info, cls: 'bg-slate-900 text-white border-teal-500/40', iconCls: 'text-teal-400' },
  };

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        aria-live="polite"
        role="status"
      >
        {toasts.map((t) => {
          const st = styles[t.type] || styles.info;
          const Icon = st.icon;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-xs font-medium ${st.cls}`}
            >
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${st.iconCls}`} />
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-slate-400 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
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
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

