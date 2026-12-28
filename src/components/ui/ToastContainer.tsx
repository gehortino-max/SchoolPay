import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useSchool();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed right-4 bottom-4 z-[60] flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-[#20A89A]" />
          ) : toast.type === 'warning' || toast.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-[#F2B84B]" />
          ) : (
            <Info className="h-5 w-5 text-[#4A9FE8]" />
          );
        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg"
          >
            <div className="mt-0.5 shrink-0">{icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#173B63]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-600">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
