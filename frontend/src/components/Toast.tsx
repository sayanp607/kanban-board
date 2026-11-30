import React from "react";
import { ToastMessage } from "../types";
import { AlertCircle, CheckCircle, Info, X } from "lucide-react";

interface ToastProps {
  toasts: ToastMessage[];
  onClose: (id: string) => void;
}

export const Toast: React.FC<ToastProps> = ({ toasts, onClose }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 sm:w-full sm:max-w-md z-50 flex flex-col gap-2.5 pointer-events-none">
      {toasts.map((toast) => {
        const isError = toast.type === "error";
        const isSuccess = toast.type === "success";

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 border-2 border-zinc-900 shadow-[4px_4px_0px_0px_#18181b] transition-all duration-300 ${
              isError
                ? "bg-[#E63946] text-white"
                : isSuccess
                ? "bg-white text-zinc-900"
                : "bg-[#F4C430] text-zinc-900"
            }`}
          >
            <div className="mt-0.5 flex-shrink-0">
              {isError && <AlertCircle className="w-5 h-5 text-white" />}
              {isSuccess && <CheckCircle className="w-5 h-5 text-emerald-600" />}
              {!isError && !isSuccess && <Info className="w-5 h-5 text-zinc-900" />}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold uppercase tracking-wider">{toast.title}</h4>
              <p className="text-xs opacity-95 mt-0.5 break-words font-medium">{toast.message}</p>
            </div>

            <button
              onClick={() => onClose(toast.id)}
              className="p-1 hover:bg-black/10 transition-colors flex-shrink-0"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
